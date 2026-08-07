/**
 * SQLite persistence for SMS autofill settings + learning observations.
 */

import type { AppDatabase } from '@/storage/local/dbWrite';
import { newId, nowIso } from '@/storage/local/ids';

import { SMS_AUTOFILL_MAX_OBSERVATIONS_PER_SIGNAL } from '../config';
import type {
  SmsAutofillLabels,
  SmsAutofillObservation,
  SmsAutofillSettings,
} from '../domain';
import { getSmsAutofillCreateStatements } from './tables';

type SettingsRow = {
  user_id: string;
  category_autofill_enabled: number;
  payee_autofill_enabled: number;
  updated_at: string;
};

type ObsRow = {
  id: string;
  user_id: string;
  signal_key: string;
  category_id: string | null;
  subcategory_id: string | null;
  payee_id: string | null;
  transaction_id: string | null;
  created_at: string;
};

const OBS_SELECT = `id, user_id, signal_key, category_id, subcategory_id, payee_id, transaction_id, created_at`;

function boolFromDb(value: unknown): boolean {
  return value === 1 || value === true;
}

function mapSettings(row: SettingsRow): SmsAutofillSettings {
  return {
    userId: row.user_id,
    categoryAutofillEnabled: boolFromDb(row.category_autofill_enabled),
    payeeAutofillEnabled: boolFromDb(row.payee_autofill_enabled),
    updatedAt: row.updated_at,
  };
}

function mapObs(row: ObsRow): SmsAutofillObservation {
  return {
    id: row.id,
    userId: row.user_id,
    signalKey: row.signal_key,
    categoryId: row.category_id,
    subcategoryId: row.subcategory_id,
    payeeId: row.payee_id,
    transactionId: row.transaction_id ?? null,
    createdAt: row.created_at,
  };
}

function hasLearnableLabels(labels: SmsAutofillLabels): boolean {
  return Boolean(labels.categoryId || labels.payeeId);
}

/** Idempotent DDL + light upgrades for existing installs. */
export async function ensureSmsAutofillTables(
  db: AppDatabase,
): Promise<void> {
  for (const sql of getSmsAutofillCreateStatements()) {
    await db.execAsync(sql);
  }
  // v23 → v24: transaction_id on observations (idempotent).
  try {
    await db.execAsync(
      `ALTER TABLE sms_autofill_observations ADD COLUMN transaction_id TEXT`,
    );
  } catch {
    // Column already exists.
  }
}

export async function ensureSmsAutofillSettings(
  db: AppDatabase,
  userId: string,
): Promise<SmsAutofillSettings> {
  await ensureSmsAutofillTables(db);
  const existing = await db.getFirstAsync<SettingsRow>(
    `SELECT user_id, category_autofill_enabled, payee_autofill_enabled, updated_at
     FROM sms_autofill_settings WHERE user_id = ?`,
    userId,
  );
  if (existing) return mapSettings(existing);

  const now = nowIso();
  await db.runAsync(
    `INSERT INTO sms_autofill_settings (
       user_id, category_autofill_enabled, payee_autofill_enabled, updated_at
     ) VALUES (?, 0, 0, ?)`,
    userId,
    now,
  );
  return {
    userId,
    categoryAutofillEnabled: false,
    payeeAutofillEnabled: false,
    updatedAt: now,
  };
}

export async function getSmsAutofillSettings(
  db: AppDatabase,
  userId: string,
): Promise<SmsAutofillSettings> {
  return ensureSmsAutofillSettings(db, userId);
}

export async function updateSmsAutofillSettings(
  db: AppDatabase,
  userId: string,
  patch: Partial<{
    categoryAutofillEnabled: boolean;
    payeeAutofillEnabled: boolean;
  }>,
): Promise<SmsAutofillSettings> {
  const current = await ensureSmsAutofillSettings(db, userId);
  const next = {
    categoryAutofillEnabled:
      patch.categoryAutofillEnabled ?? current.categoryAutofillEnabled,
    payeeAutofillEnabled:
      patch.payeeAutofillEnabled ?? current.payeeAutofillEnabled,
  };
  const now = nowIso();
  await db.runAsync(
    `UPDATE sms_autofill_settings
     SET category_autofill_enabled = ?,
         payee_autofill_enabled = ?,
         updated_at = ?
     WHERE user_id = ?`,
    next.categoryAutofillEnabled ? 1 : 0,
    next.payeeAutofillEnabled ? 1 : 0,
    now,
    userId,
  );
  return { userId, ...next, updatedAt: now };
}

/**
 * Drop oldest rows for this signal so only the latest window remains.
 */
async function trimSignalWindow(
  db: AppDatabase,
  userId: string,
  signalKey: string,
): Promise<void> {
  const max = SMS_AUTOFILL_MAX_OBSERVATIONS_PER_SIGNAL;
  if (max <= 0) return;
  await db.runAsync(
    `DELETE FROM sms_autofill_observations
     WHERE user_id = ?
       AND signal_key = ?
       AND id NOT IN (
         SELECT id FROM sms_autofill_observations
         WHERE user_id = ? AND signal_key = ?
         ORDER BY created_at DESC
         LIMIT ?
       )`,
    userId,
    signalKey,
    userId,
    signalKey,
    max,
  );
}

async function insertObservationRow(
  db: AppDatabase,
  userId: string,
  signalKey: string,
  labels: SmsAutofillLabels,
  createdAt: string,
  transactionId: string | null,
): Promise<void> {
  await db.runAsync(
    `INSERT INTO sms_autofill_observations (
       id, user_id, signal_key, category_id, subcategory_id, payee_id,
       transaction_id, created_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    newId(),
    userId,
    signalKey,
    labels.categoryId,
    labels.subcategoryId,
    labels.payeeId,
    transactionId,
    createdAt,
  );
}

/**
 * Learn one sample. If `transactionId` is set, replaces any prior row for
 * that txn (edit / correction path — avoids the “one bad label locks prefill” trap).
 * Then trims to the sliding window per signal key.
 */
export async function upsertSmsAutofillObservation(
  db: AppDatabase,
  userId: string,
  signalKey: string,
  labels: SmsAutofillLabels,
  options?: { transactionId?: string | null },
): Promise<void> {
  if (!signalKey || !hasLearnableLabels(labels)) return;
  await ensureSmsAutofillTables(db);

  const transactionId = options?.transactionId ?? null;
  if (transactionId) {
    await db.runAsync(
      `DELETE FROM sms_autofill_observations
       WHERE user_id = ? AND transaction_id = ?`,
      userId,
      transactionId,
    );
  }

  await insertObservationRow(
    db,
    userId,
    signalKey,
    labels,
    nowIso(),
    transactionId,
  );
  await trimSignalWindow(db, userId, signalKey);
}

/** @deprecated use upsertSmsAutofillObservation — kept name for call sites. */
export async function insertSmsAutofillObservation(
  db: AppDatabase,
  userId: string,
  signalKey: string,
  labels: SmsAutofillLabels,
  options?: { transactionId?: string | null },
): Promise<void> {
  return upsertSmsAutofillObservation(db, userId, signalKey, labels, options);
}

export async function listObservationsForSignal(
  db: AppDatabase,
  userId: string,
  signalKey: string,
): Promise<SmsAutofillObservation[]> {
  await ensureSmsAutofillTables(db);
  const rows = await db.getAllAsync<ObsRow>(
    `SELECT ${OBS_SELECT}
     FROM sms_autofill_observations
     WHERE user_id = ? AND signal_key = ?
     ORDER BY created_at ASC`,
    userId,
    signalKey,
  );
  return rows.map(mapObs);
}

export async function countSmsAutofillObservations(
  db: AppDatabase,
  userId: string,
): Promise<number> {
  await ensureSmsAutofillTables(db);
  const row = await db.getFirstAsync<{ c: number }>(
    `SELECT COUNT(*) AS c FROM sms_autofill_observations WHERE user_id = ?`,
    userId,
  );
  return row?.c ?? 0;
}

/** Wipe all learned rows for this user (keeps toggles). */
export async function clearSmsAutofillLearnings(
  db: AppDatabase,
  userId: string,
): Promise<void> {
  await ensureSmsAutofillTables(db);
  await db.runAsync(
    `DELETE FROM sms_autofill_observations WHERE user_id = ?`,
    userId,
  );
}

/** Replace all learnings with a fresh observation set (relearn path). */
export async function replaceSmsAutofillObservations(
  db: AppDatabase,
  userId: string,
  rows: Array<{
    signalKey: string;
    labels: SmsAutofillLabels;
    transactionId?: string | null;
  }>,
): Promise<number> {
  await ensureSmsAutofillTables(db);
  await db.runAsync(
    `DELETE FROM sms_autofill_observations WHERE user_id = ?`,
    userId,
  );

  const now = nowIso();
  let inserted = 0;
  // Group by signal to apply window after bulk insert.
  const perKeyCount = new Map<string, number>();

  for (const row of rows) {
    if (!row.signalKey || !hasLearnableLabels(row.labels)) continue;
    const used = perKeyCount.get(row.signalKey) ?? 0;
    if (used >= SMS_AUTOFILL_MAX_OBSERVATIONS_PER_SIGNAL) continue;
    await insertObservationRow(
      db,
      userId,
      row.signalKey,
      row.labels,
      now,
      row.transactionId ?? null,
    );
    perKeyCount.set(row.signalKey, used + 1);
    inserted += 1;
  }
  return inserted;
}
