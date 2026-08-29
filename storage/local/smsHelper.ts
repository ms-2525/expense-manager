/**
 * SMS helper store — sync watermark, keyword settings, account chips,
 * fingerprint Cancel/Added state (PRD-sms §12.2).
 */

import { z } from 'zod';

import type { SmsKeywordGroups } from '@/domain/sms';
import { mergeMigratedFingerprintState } from '@/domain/sms';
import type { AppDatabase } from './dbWrite';
import { runDbWrite } from './dbWrite';
import { newId, nowIso } from './ids';
import { DEFAULT_SMS_KEYWORDS } from './smsKeywordDefaults';

const keywordArraySchema = z.array(z.string());

const keywordGroupsSchema = z.object({
  expense: keywordArraySchema,
  income: keywordArraySchema,
  skip: keywordArraySchema,
  currency: keywordArraySchema,
  excludeAccountNumbers: keywordArraySchema,
});

export type SmsFingerprintState = 'cancelled' | 'added';

export type SmsSyncState = {
  userId: string;
  lastSmsSyncAt: string | null;
  updatedAt: string;
};

export type SmsHelperFeatureToggles = {
  parsingEnabled: boolean;
  liveNotificationsEnabled: boolean;
};

export type SmsHelperSettings = SmsKeywordGroups &
  SmsHelperFeatureToggles & {
    userId: string;
    updatedAt: string;
  };

export type SmsAccountKeyword = {
  id: string;
  userId: string;
  accountId: string;
  keyword: string;
  createdAt: string;
};

export type SmsFingerprintRow = {
  id: string;
  userId: string;
  fingerprint: string;
  state: SmsFingerprintState;
  transactionId: string | null;
  updatedAt: string;
};

type SettingsDbRow = {
  user_id: string;
  expense_keywords_json: string;
  income_keywords_json: string;
  skip_keywords_json: string;
  currency_keywords_json: string;
  merchant_keywords_json: string;
  balance_keywords_json: string;
  exclude_account_numbers_json: string;
  parsing_enabled?: number | null;
  live_notifications_enabled?: number | null;
  updated_at: string;
};

function boolFromDb(value: unknown, defaultValue = false): boolean {
  if (value === 1 || value === true) return true;
  if (value === 0 || value === false) return false;
  return defaultValue;
}

type AccountKeywordDbRow = {
  id: string;
  user_id: string;
  account_id: string;
  keyword: string;
  created_at: string;
};

type FingerprintDbRow = {
  id: string;
  user_id: string;
  fingerprint: string;
  state: SmsFingerprintState;
  transaction_id: string | null;
  updated_at: string;
};

function parseKeywordJson(raw: string, field: string): string[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(`Invalid JSON in sms_helper_settings.${field}.`);
  }
  const result = keywordArraySchema.safeParse(parsed);
  if (!result.success) {
    throw new Error(`Invalid keyword array in sms_helper_settings.${field}.`);
  }
  return result.data;
}

function mapSettingsRow(row: SettingsDbRow): SmsHelperSettings {
  return {
    userId: row.user_id,
    expense: parseKeywordJson(row.expense_keywords_json, 'expense_keywords_json'),
    income: parseKeywordJson(row.income_keywords_json, 'income_keywords_json'),
    skip: parseKeywordJson(row.skip_keywords_json, 'skip_keywords_json'),
    currency: parseKeywordJson(
      row.currency_keywords_json,
      'currency_keywords_json',
    ),
    excludeAccountNumbers: parseKeywordJson(
      row.exclude_account_numbers_json,
      'exclude_account_numbers_json',
    ),
    parsingEnabled: boolFromDb(row.parsing_enabled),
    liveNotificationsEnabled: boolFromDb(row.live_notifications_enabled),
    updatedAt: row.updated_at,
  };
}

function serializeKeywordGroups(groups: SmsKeywordGroups): {
  expense_keywords_json: string;
  income_keywords_json: string;
  skip_keywords_json: string;
  currency_keywords_json: string;
  merchant_keywords_json: string;
  balance_keywords_json: string;
  exclude_account_numbers_json: string;
} {
  const parsed = keywordGroupsSchema.parse(groups);
  return {
    expense_keywords_json: JSON.stringify(parsed.expense),
    income_keywords_json: JSON.stringify(parsed.income),
    skip_keywords_json: JSON.stringify(parsed.skip),
    currency_keywords_json: JSON.stringify(parsed.currency),
    merchant_keywords_json: '[]',
    balance_keywords_json: '[]',
    exclude_account_numbers_json: JSON.stringify(parsed.excludeAccountNumbers),
  };
}

function mapAccountKeywordRow(row: AccountKeywordDbRow): SmsAccountKeyword {
  return {
    id: row.id,
    userId: row.user_id,
    accountId: row.account_id,
    keyword: row.keyword,
    createdAt: row.created_at,
  };
}

function mapFingerprintRow(row: FingerprintDbRow): SmsFingerprintRow {
  return {
    id: row.id,
    userId: row.user_id,
    fingerprint: row.fingerprint,
    state: row.state,
    transactionId: row.transaction_id,
    updatedAt: row.updated_at,
  };
}

/** Create sync row + default keyword settings when missing (idempotent). */
export async function ensureSmsHelperStore(
  db: AppDatabase,
  userId: string,
): Promise<void> {
  const now = nowIso();

  const syncRow = await db.getFirstAsync<{ user_id: string }>(
    'SELECT user_id FROM sms_sync_state WHERE user_id = ?',
    userId,
  );
  if (!syncRow) {
    await db.runAsync(
      `INSERT INTO sms_sync_state (user_id, last_sms_sync_at, updated_at)
       VALUES (?, ?, ?)`,
      userId,
      null,
      now,
    );
  }

  const settingsRow = await db.getFirstAsync<{ user_id: string }>(
    'SELECT user_id FROM sms_helper_settings WHERE user_id = ?',
    userId,
  );
  if (!settingsRow) {
    const json = serializeKeywordGroups(DEFAULT_SMS_KEYWORDS);
    await db.runAsync(
      `INSERT INTO sms_helper_settings (
        user_id,
        expense_keywords_json,
        income_keywords_json,
        skip_keywords_json,
        currency_keywords_json,
        merchant_keywords_json,
        balance_keywords_json,
        exclude_account_numbers_json,
        parsing_enabled,
        live_notifications_enabled,
        updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      userId,
      json.expense_keywords_json,
      json.income_keywords_json,
      json.skip_keywords_json,
      json.currency_keywords_json,
      json.merchant_keywords_json,
      json.balance_keywords_json,
      json.exclude_account_numbers_json,
      0,
      0,
      now,
    );
  }
}

export async function getSmsSyncState(
  db: AppDatabase,
  userId: string,
): Promise<SmsSyncState | null> {
  const row = await db.getFirstAsync<{
    user_id: string;
    last_sms_sync_at: string | null;
    updated_at: string;
  }>(
    `SELECT user_id, last_sms_sync_at, updated_at
     FROM sms_sync_state WHERE user_id = ?`,
    userId,
  );
  if (!row) return null;
  return {
    userId: row.user_id,
    lastSmsSyncAt: row.last_sms_sync_at,
    updatedAt: row.updated_at,
  };
}

export async function updateSmsSyncWatermark(
  db: AppDatabase,
  userId: string,
  lastSmsSyncAt: string | null,
): Promise<void> {
  await runDbWrite(async () => {
    const now = nowIso();
    const result = await db.runAsync(
      `UPDATE sms_sync_state
       SET last_sms_sync_at = ?, updated_at = ?
       WHERE user_id = ?`,
      lastSmsSyncAt,
      now,
      userId,
    );
    if (result.changes === 0) {
      throw new Error('SMS sync state missing — call ensureSmsHelperStore first.');
    }
  });
}

export async function getSmsHelperSettings(
  db: AppDatabase,
  userId: string,
): Promise<SmsHelperSettings | null> {
  const row = await db.getFirstAsync<SettingsDbRow>(
    `SELECT
       user_id,
       expense_keywords_json,
       income_keywords_json,
       skip_keywords_json,
       currency_keywords_json,
       merchant_keywords_json,
       balance_keywords_json,
       exclude_account_numbers_json,
       parsing_enabled,
       live_notifications_enabled,
       updated_at
     FROM sms_helper_settings WHERE user_id = ?`,
    userId,
  );
  return row ? mapSettingsRow(row) : null;
}

export async function updateSmsHelperSettings(
  db: AppDatabase,
  userId: string,
  groups: SmsKeywordGroups,
): Promise<SmsHelperSettings> {
  return runDbWrite(async () => {
    const now = nowIso();
    const json = serializeKeywordGroups(groups);
    const result = await db.runAsync(
      `UPDATE sms_helper_settings SET
         expense_keywords_json = ?,
         income_keywords_json = ?,
         skip_keywords_json = ?,
         currency_keywords_json = ?,
         merchant_keywords_json = ?,
         balance_keywords_json = ?,
         exclude_account_numbers_json = ?,
         updated_at = ?
       WHERE user_id = ?`,
      json.expense_keywords_json,
      json.income_keywords_json,
      json.skip_keywords_json,
      json.currency_keywords_json,
      json.merchant_keywords_json,
      json.balance_keywords_json,
      json.exclude_account_numbers_json,
      now,
      userId,
    );
    if (result.changes === 0) {
      throw new Error(
        'SMS helper settings missing — call ensureSmsHelperStore first.',
      );
    }
    const updated = await getSmsHelperSettings(db, userId);
    if (!updated) {
      throw new Error('SMS helper settings missing after update.');
    }
    return updated;
  });
}

export async function updateSmsHelperFeatureToggles(
  db: AppDatabase,
  userId: string,
  toggles: Partial<SmsHelperFeatureToggles>,
): Promise<SmsHelperSettings> {
  const current = await getSmsHelperSettings(db, userId);
  if (!current) {
    throw new Error(
      'SMS helper settings missing — call ensureSmsHelperStore first.',
    );
  }
  return runDbWrite(async () => {
    const now = nowIso();
    const parsingEnabled = toggles.parsingEnabled ?? current.parsingEnabled;
    const liveNotificationsEnabled =
      toggles.liveNotificationsEnabled ?? current.liveNotificationsEnabled;
    const result = await db.runAsync(
      `UPDATE sms_helper_settings SET
         parsing_enabled = ?,
         live_notifications_enabled = ?,
         updated_at = ?
       WHERE user_id = ?`,
      parsingEnabled ? 1 : 0,
      liveNotificationsEnabled ? 1 : 0,
      now,
      userId,
    );
    if (result.changes === 0) {
      throw new Error(
        'SMS helper settings missing — call ensureSmsHelperStore first.',
      );
    }
    const updated = await getSmsHelperSettings(db, userId);
    if (!updated) {
      throw new Error('SMS helper settings missing after toggle update.');
    }
    return updated;
  });
}

export async function listSmsAccountKeywords(
  db: AppDatabase,
  userId: string,
  accountId?: string,
): Promise<SmsAccountKeyword[]> {
  const rows = accountId
    ? await db.getAllAsync<AccountKeywordDbRow>(
        `SELECT id, user_id, account_id, keyword, created_at
         FROM sms_account_keywords
         WHERE user_id = ? AND account_id = ?
         ORDER BY lower(keyword) ASC`,
        userId,
        accountId,
      )
    : await db.getAllAsync<AccountKeywordDbRow>(
        `SELECT id, user_id, account_id, keyword, created_at
         FROM sms_account_keywords
         WHERE user_id = ?
         ORDER BY account_id ASC, lower(keyword) ASC`,
        userId,
      );
  return rows.map(mapAccountKeywordRow);
}

export async function addSmsAccountKeyword(
  db: AppDatabase,
  userId: string,
  accountId: string,
  keyword: string,
): Promise<SmsAccountKeyword> {
  const trimmed = keyword.trim();
  if (!trimmed) {
    throw new Error('Account keyword cannot be empty.');
  }
  const id = newId();
  const createdAt = nowIso();
  await runDbWrite(async () => {
    await db.runAsync(
      `INSERT INTO sms_account_keywords (id, user_id, account_id, keyword, created_at)
       VALUES (?, ?, ?, ?, ?)`,
      id,
      userId,
      accountId,
      trimmed,
      createdAt,
    );
  });
  return {
    id,
    userId,
    accountId,
    keyword: trimmed,
    createdAt,
  };
}

export async function removeSmsAccountKeyword(
  db: AppDatabase,
  userId: string,
  keywordId: string,
): Promise<void> {
  await runDbWrite(async () => {
    const result = await db.runAsync(
      `DELETE FROM sms_account_keywords WHERE id = ? AND user_id = ?`,
      keywordId,
      userId,
    );
    if (result.changes === 0) {
      throw new Error('Account keyword not found.');
    }
  });
}

/** Remove all keywords for one account (reset to empty default). */
export async function clearSmsAccountKeywords(
  db: AppDatabase,
  userId: string,
  accountId: string,
): Promise<void> {
  await runDbWrite(async () => {
    await db.runAsync(
      `DELETE FROM sms_account_keywords WHERE user_id = ? AND account_id = ?`,
      userId,
      accountId,
    );
  });
}

export async function getSmsFingerprint(
  db: AppDatabase,
  userId: string,
  fingerprint: string,
): Promise<SmsFingerprintRow | null> {
  const row = await db.getFirstAsync<FingerprintDbRow>(
    `SELECT id, user_id, fingerprint, state, transaction_id, updated_at
     FROM sms_fingerprint_state
     WHERE user_id = ? AND fingerprint = ?`,
    userId,
    fingerprint,
  );
  return row ? mapFingerprintRow(row) : null;
}

export async function listSmsFingerprints(
  db: AppDatabase,
  userId: string,
  state?: SmsFingerprintState,
): Promise<SmsFingerprintRow[]> {
  const rows = state
    ? await db.getAllAsync<FingerprintDbRow>(
        `SELECT id, user_id, fingerprint, state, transaction_id, updated_at
         FROM sms_fingerprint_state
         WHERE user_id = ? AND state = ?
         ORDER BY updated_at DESC`,
        userId,
        state,
      )
    : await db.getAllAsync<FingerprintDbRow>(
        `SELECT id, user_id, fingerprint, state, transaction_id, updated_at
         FROM sms_fingerprint_state
         WHERE user_id = ?
         ORDER BY updated_at DESC`,
        userId,
      );
  return rows.map(mapFingerprintRow);
}

async function upsertSmsFingerprint(
  db: AppDatabase,
  userId: string,
  fingerprint: string,
  state: SmsFingerprintState,
  transactionId: string | null,
): Promise<SmsFingerprintRow> {
  const now = nowIso();
  const existing = await getSmsFingerprint(db, userId, fingerprint);
  const id = existing?.id ?? newId();

  await db.runAsync(
    `INSERT INTO sms_fingerprint_state (
       id, user_id, fingerprint, state, transaction_id, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id, fingerprint) DO UPDATE SET
       state = excluded.state,
       transaction_id = excluded.transaction_id,
       updated_at = excluded.updated_at`,
    id,
    userId,
    fingerprint,
    state,
    transactionId,
    now,
  );

  const row = await getSmsFingerprint(db, userId, fingerprint);
  if (!row) {
    throw new Error('Fingerprint upsert failed.');
  }
  return row;
}

export async function upsertSmsFingerprintCancelled(
  db: AppDatabase,
  userId: string,
  fingerprint: string,
): Promise<SmsFingerprintRow> {
  return runDbWrite(() =>
    upsertSmsFingerprint(db, userId, fingerprint, 'cancelled', null),
  );
}

/**
 * Move Cancel/Added state from a pre-enrich `hash:…` key to canonical `dev:…`.
 * Called when live inbox enrich succeeds so Soft/Hard rescan shares one identity.
 * When both keys exist, merges so `added` is not dropped in favour of `cancelled`.
 */
export async function migrateSmsFingerprintState(
  db: AppDatabase,
  userId: string,
  fromFingerprint: string,
  toFingerprint: string,
): Promise<void> {
  if (fromFingerprint === toFingerprint) return;
  await runDbWrite(async () => {
    const from = await getSmsFingerprint(db, userId, fromFingerprint);
    if (!from) return;
    const to = await getSmsFingerprint(db, userId, toFingerprint);
    const merged = mergeMigratedFingerprintState(
      { state: from.state, transactionId: from.transactionId },
      to
        ? { state: to.state, transactionId: to.transactionId }
        : null,
    );
    await upsertSmsFingerprint(
      db,
      userId,
      toFingerprint,
      merged.state,
      merged.transactionId,
    );
    await db.runAsync(
      `DELETE FROM sms_fingerprint_state
       WHERE user_id = ? AND fingerprint = ?`,
      userId,
      fromFingerprint,
    );
  });
}

/**
 * Mark fingerprint `added` inside an already-open `runDbWrite` /
 * `withDbTransaction` (SMS Save). Nested `runDbWrite` deadlocks.
 */
export async function upsertSmsFingerprintAddedInWrite(
  db: AppDatabase,
  userId: string,
  fingerprint: string,
  transactionId: string,
): Promise<SmsFingerprintRow> {
  return upsertSmsFingerprint(
    db,
    userId,
    fingerprint,
    'added',
    transactionId,
  );
}

export async function upsertSmsFingerprintAdded(
  db: AppDatabase,
  userId: string,
  fingerprint: string,
  transactionId: string,
): Promise<SmsFingerprintRow> {
  return runDbWrite(() =>
    upsertSmsFingerprintAddedInWrite(db, userId, fingerprint, transactionId),
  );
}

/** Detach SMS or txn hard-delete — fingerprint is free again. */
export async function clearSmsFingerprintAdded(
  db: AppDatabase,
  userId: string,
  fingerprint: string,
): Promise<void> {
  await db.runAsync(
    `DELETE FROM sms_fingerprint_state
     WHERE user_id = ? AND fingerprint = ? AND state = 'added'`,
    userId,
    fingerprint,
  );
}

/**
 * Hard-delete of a transaction — drop linked `added` fingerprints so the SMS
 * can reappear after Full Rescan / next sync (ON DELETE SET NULL alone leaves
 * state='added' and hides the message forever).
 */
export async function clearSmsFingerprintsForTransaction(
  db: AppDatabase,
  userId: string,
  transactionId: string,
): Promise<void> {
  await db.runAsync(
    `DELETE FROM sms_fingerprint_state
     WHERE user_id = ? AND transaction_id = ? AND state = 'added'`,
    userId,
    transactionId,
  );
}

/**
 * Account delete cascade — free fingerprints for every txn about to be removed.
 */
export async function clearSmsFingerprintsForAccountTransactions(
  db: AppDatabase,
  userId: string,
  accountId: string,
): Promise<void> {
  await db.runAsync(
    `DELETE FROM sms_fingerprint_state
     WHERE user_id = ?
       AND state = 'added'
       AND transaction_id IN (
         SELECT id FROM transactions
         WHERE user_id = ?
           AND (outflow_account_id = ? OR inflow_account_id = ?)
       )`,
    userId,
    userId,
    accountId,
    accountId,
  );
}

/** Full Rescan — restore previously cancelled SMS (S07). */
export async function clearCancelledSmsFingerprints(
  db: AppDatabase,
  userId: string,
): Promise<number> {
  return runDbWrite(async () => {
    const result = await db.runAsync(
      `DELETE FROM sms_fingerprint_state
       WHERE user_id = ? AND state = 'cancelled'`,
      userId,
    );
    return result.changes;
  });
}

export { DEFAULT_SMS_KEYWORDS };
