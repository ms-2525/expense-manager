import type { AppDatabase } from '../dbWrite';
import { DEFAULT_SMS_KEYWORDS } from '../smsKeywordDefaults';
import {
  addSmsAccountKeyword,
  clearCancelledSmsFingerprints,
  clearSmsFingerprintAdded,
  clearSmsFingerprintsForTransaction,
  ensureSmsHelperStore,
  getSmsFingerprint,
  getSmsHelperSettings,
  getSmsSyncState,
  listSmsAccountKeywords,
  listSmsFingerprints,
  removeSmsAccountKeyword,
  updateSmsHelperSettings,
  updateSmsSyncWatermark,
  upsertSmsFingerprintAdded,
  upsertSmsFingerprintCancelled,
} from '../smsHelper';

jest.mock('expo-crypto', () => {
  let n = 0;
  return {
    randomUUID: jest.fn(() => {
      n += 1;
      return `sms-id-${n}`;
    }),
  };
});

const USER_ID = 'user-sms-test';
const ACCOUNT_ID = 'acct-hdfc';

type Row = Record<string, unknown>;

function createSmsTestDb() {
  const syncState: Row[] = [];
  const helperSettings: Row[] = [];
  const accountKeywords: Row[] = [];
  const fingerprints: Row[] = [];

  const db = {
    async getFirstAsync<T>(sql: string, ...params: unknown[]): Promise<T | null> {
      if (sql.includes('FROM sms_sync_state')) {
        const [userId] = params as [string];
        const row = syncState.find((r) => r.user_id === userId);
        return (row as T) ?? null;
      }
      if (sql.includes('FROM sms_helper_settings')) {
        const [userId] = params as [string];
        const row = helperSettings.find((r) => r.user_id === userId);
        return (row as T) ?? null;
      }
      if (sql.includes('FROM sms_fingerprint_state')) {
        const [userId, fingerprint] = params as [string, string];
        const row = fingerprints.find(
          (r) => r.user_id === userId && r.fingerprint === fingerprint,
        );
        return (row as T) ?? null;
      }
      return null;
    },

    async getAllAsync<T>(sql: string, ...params: unknown[]): Promise<T[]> {
      if (sql.includes('FROM sms_account_keywords')) {
        const [userId, accountId] = params as [string, string?];
        let rows = accountKeywords.filter((r) => r.user_id === userId);
        if (accountId) {
          rows = rows.filter((r) => r.account_id === accountId);
        }
        rows = [...rows].sort((a, b) => {
          if (a.account_id !== b.account_id) {
            return String(a.account_id).localeCompare(String(b.account_id));
          }
          return String(a.keyword).toLowerCase().localeCompare(
            String(b.keyword).toLowerCase(),
          );
        });
        return rows as T[];
      }
      if (sql.includes('FROM sms_fingerprint_state')) {
        const [userId, state] = params as [string, string?];
        let rows = fingerprints.filter((r) => r.user_id === userId);
        if (state) {
          rows = rows.filter((r) => r.state === state);
        }
        return rows as T[];
      }
      return [] as T[];
    },

    async runAsync(sql: string, ...params: unknown[]) {
      if (sql.includes('INSERT INTO sms_sync_state')) {
        const [userId, lastSync, updatedAt] = params as [
          string,
          string | null,
          string,
        ];
        syncState.push({
          user_id: userId,
          last_sms_sync_at: lastSync,
          updated_at: updatedAt,
        });
        return { changes: 1 };
      }

      if (sql.includes('UPDATE sms_sync_state')) {
        const [lastSync, updatedAt, userId] = params as [
          string | null,
          string,
          string,
        ];
        const row = syncState.find((r) => r.user_id === userId);
        if (!row) return { changes: 0 };
        row.last_sms_sync_at = lastSync;
        row.updated_at = updatedAt;
        return { changes: 1 };
      }

      if (sql.includes('INSERT INTO sms_helper_settings')) {
        const [
          userId,
          expense,
          income,
          skip,
          currency,
          merchant,
          balance,
          exclude,
          updatedAt,
        ] = params as string[];
        helperSettings.push({
          user_id: userId,
          expense_keywords_json: expense,
          income_keywords_json: income,
          skip_keywords_json: skip,
          currency_keywords_json: currency,
          merchant_keywords_json: merchant,
          balance_keywords_json: balance,
          exclude_account_numbers_json: exclude,
          updated_at: updatedAt,
        });
        return { changes: 1 };
      }

      if (sql.includes('UPDATE sms_helper_settings')) {
        const [
          expense,
          income,
          skip,
          currency,
          merchant,
          balance,
          exclude,
          updatedAt,
          userId,
        ] = params as string[];
        const row = helperSettings.find((r) => r.user_id === userId);
        if (!row) return { changes: 0 };
        row.expense_keywords_json = expense;
        row.income_keywords_json = income;
        row.skip_keywords_json = skip;
        row.currency_keywords_json = currency;
        row.merchant_keywords_json = merchant;
        row.balance_keywords_json = balance;
        row.exclude_account_numbers_json = exclude;
        row.updated_at = updatedAt;
        return { changes: 1 };
      }

      if (sql.includes('INSERT INTO sms_account_keywords')) {
        const [id, userId, accountId, keyword, createdAt] = params as string[];
        const dup = accountKeywords.some(
          (r) =>
            r.user_id === userId &&
            r.account_id === accountId &&
            String(r.keyword).toLowerCase() === keyword.toLowerCase(),
        );
        if (dup) {
          const err = new Error('UNIQUE constraint failed');
          (err as Error & { code?: string }).code = 'SQLITE_CONSTRAINT_UNIQUE';
          throw err;
        }
        accountKeywords.push({
          id,
          user_id: userId,
          account_id: accountId,
          keyword,
          created_at: createdAt,
        });
        return { changes: 1 };
      }

      if (sql.includes('DELETE FROM sms_account_keywords')) {
        const [keywordId, userId] = params as [string, string];
        const idx = accountKeywords.findIndex(
          (r) => r.id === keywordId && r.user_id === userId,
        );
        if (idx < 0) return { changes: 0 };
        accountKeywords.splice(idx, 1);
        return { changes: 1 };
      }

      if (sql.includes('INSERT INTO sms_fingerprint_state')) {
        const [id, userId, fingerprint, state, transactionId, updatedAt] =
          params as [string, string, string, string, string | null, string];
        const existing = fingerprints.findIndex(
          (r) => r.user_id === userId && r.fingerprint === fingerprint,
        );
        if (existing >= 0) {
          fingerprints[existing] = {
            ...fingerprints[existing],
            state,
            transaction_id: transactionId,
            updated_at: updatedAt,
          };
        } else {
          fingerprints.push({
            id,
            user_id: userId,
            fingerprint,
            state,
            transaction_id: transactionId,
            updated_at: updatedAt,
          });
        }
        return { changes: 1 };
      }

      if (sql.includes('DELETE FROM sms_fingerprint_state') && sql.includes('transaction_id IN')) {
        // In-memory mock has no transactions table; tests cover the single-txn helper.
        return { changes: 0 };
      }

      if (
        sql.includes('DELETE FROM sms_fingerprint_state') &&
        sql.includes('transaction_id = ?')
      ) {
        const [userId, transactionId] = params as [string, string];
        const before = fingerprints.length;
        for (let i = fingerprints.length - 1; i >= 0; i -= 1) {
          if (
            fingerprints[i].user_id === userId &&
            fingerprints[i].transaction_id === transactionId &&
            fingerprints[i].state === 'added'
          ) {
            fingerprints.splice(i, 1);
          }
        }
        return { changes: before - fingerprints.length };
      }

      if (sql.includes("state = 'added'") && sql.includes('fingerprint = ?')) {
        const [userId, fingerprint] = params as [string, string];
        const idx = fingerprints.findIndex(
          (r) =>
            r.user_id === userId &&
            r.fingerprint === fingerprint &&
            r.state === 'added',
        );
        if (idx < 0) return { changes: 0 };
        fingerprints.splice(idx, 1);
        return { changes: 1 };
      }

      if (sql.includes("state = 'cancelled'")) {
        const [userId] = params as [string];
        const before = fingerprints.length;
        for (let i = fingerprints.length - 1; i >= 0; i -= 1) {
          if (
            fingerprints[i].user_id === userId &&
            fingerprints[i].state === 'cancelled'
          ) {
            fingerprints.splice(i, 1);
          }
        }
        return { changes: before - fingerprints.length };
      }

      return { changes: 0 };
    },
  };

  return db as unknown as AppDatabase;
}

describe('smsHelper store (S01)', () => {
  it('seeds sync watermark null and default keyword groups', async () => {
    const db = createSmsTestDb();
    await ensureSmsHelperStore(db, USER_ID);

    const sync = await getSmsSyncState(db, USER_ID);
    expect(sync).not.toBeNull();
    expect(sync!.lastSmsSyncAt).toBeNull();

    const settings = await getSmsHelperSettings(db, USER_ID);
    expect(settings).not.toBeNull();
    expect(settings!.expense).toEqual(DEFAULT_SMS_KEYWORDS.expense);
    expect(settings!.income).toEqual(DEFAULT_SMS_KEYWORDS.income);
    expect(settings!.skip).toEqual(DEFAULT_SMS_KEYWORDS.skip);
    expect(settings!.currency).toEqual(DEFAULT_SMS_KEYWORDS.currency);
    expect(settings!.excludeAccountNumbers).toEqual([]);
  });

  it('updates sync watermark', async () => {
    const db = createSmsTestDb();
    await ensureSmsHelperStore(db, USER_ID);

    const stamp = '2026-08-01T10:00:00.000Z';
    await updateSmsSyncWatermark(db, USER_ID, stamp);

    const sync = await getSmsSyncState(db, USER_ID);
    expect(sync!.lastSmsSyncAt).toBe(stamp);
  });

  it('reads and updates global keyword settings', async () => {
    const db = createSmsTestDb();
    await ensureSmsHelperStore(db, USER_ID);

    const updated = await updateSmsHelperSettings(db, USER_ID, {
      ...DEFAULT_SMS_KEYWORDS,
      expense: ['debited', 'custom-expense'],
    });
    expect(updated.expense).toEqual(['debited', 'custom-expense']);

    const loaded = await getSmsHelperSettings(db, USER_ID);
    expect(loaded!.expense).toEqual(['debited', 'custom-expense']);
  });

  it('manages per-account keyword chips', async () => {
    const db = createSmsTestDb();
    await ensureSmsHelperStore(db, USER_ID);

    const kw1 = await addSmsAccountKeyword(db, USER_ID, ACCOUNT_ID, 'HDFC');
    const kw2 = await addSmsAccountKeyword(db, USER_ID, ACCOUNT_ID, 'XX4821');

    const forAccount = await listSmsAccountKeywords(db, USER_ID, ACCOUNT_ID);
    expect(forAccount).toHaveLength(2);
    expect(forAccount.map((k) => k.keyword)).toEqual(['HDFC', 'XX4821']);

    await removeSmsAccountKeyword(db, USER_ID, kw1.id);
    const remaining = await listSmsAccountKeywords(db, USER_ID, ACCOUNT_ID);
    expect(remaining).toHaveLength(1);
    expect(remaining[0].id).toBe(kw2.id);
  });

  it('rejects duplicate account keywords (case-insensitive)', async () => {
    const db = createSmsTestDb();
    await ensureSmsHelperStore(db, USER_ID);
    await addSmsAccountKeyword(db, USER_ID, ACCOUNT_ID, 'HDFC');

    await expect(
      addSmsAccountKeyword(db, USER_ID, ACCOUNT_ID, 'hdfc'),
    ).rejects.toThrow();
  });

  it('upserts cancelled and added fingerprint states', async () => {
    const db = createSmsTestDb();
    await ensureSmsHelperStore(db, USER_ID);

    const fp = 'device-sms-12345';
    const cancelled = await upsertSmsFingerprintCancelled(db, USER_ID, fp);
    expect(cancelled.state).toBe('cancelled');
    expect(cancelled.transactionId).toBeNull();

    const loaded = await getSmsFingerprint(db, USER_ID, fp);
    expect(loaded!.state).toBe('cancelled');

    const txnId = 'txn-abc';
    const added = await upsertSmsFingerprintAdded(db, USER_ID, fp, txnId);
    expect(added.state).toBe('added');
    expect(added.transactionId).toBe(txnId);
  });

  it('clears added fingerprint on detach', async () => {
    const db = createSmsTestDb();
    await ensureSmsHelperStore(db, USER_ID);

    const fp = 'fp-detach';
    await upsertSmsFingerprintAdded(db, USER_ID, fp, 'txn-1');
    await clearSmsFingerprintAdded(db, USER_ID, fp);

    const row = await getSmsFingerprint(db, USER_ID, fp);
    expect(row).toBeNull();
  });

  it('clears added fingerprint by transaction id (hard delete)', async () => {
    const db = createSmsTestDb();
    await ensureSmsHelperStore(db, USER_ID);

    await upsertSmsFingerprintAdded(db, USER_ID, 'fp-keep', 'txn-other');
    await upsertSmsFingerprintAdded(db, USER_ID, 'fp-del', 'txn-gone');
    await clearSmsFingerprintsForTransaction(db, USER_ID, 'txn-gone');

    expect(await getSmsFingerprint(db, USER_ID, 'fp-del')).toBeNull();
    expect(await getSmsFingerprint(db, USER_ID, 'fp-keep')).not.toBeNull();
  });

  it('clears only cancelled fingerprints for full rescan', async () => {
    const db = createSmsTestDb();
    await ensureSmsHelperStore(db, USER_ID);

    await upsertSmsFingerprintCancelled(db, USER_ID, 'fp-cancel-1');
    await upsertSmsFingerprintCancelled(db, USER_ID, 'fp-cancel-2');
    await upsertSmsFingerprintAdded(db, USER_ID, 'fp-added', 'txn-keep');

    const cleared = await clearCancelledSmsFingerprints(db, USER_ID);
    expect(cleared).toBe(2);

    const remaining = await listSmsFingerprints(db, USER_ID);
    expect(remaining).toHaveLength(1);
    expect(remaining[0].fingerprint).toBe('fp-added');
    expect(remaining[0].state).toBe('added');
  });

  it('ensureSmsHelperStore is idempotent', async () => {
    const db = createSmsTestDb();
    await ensureSmsHelperStore(db, USER_ID);
    await updateSmsHelperSettings(db, USER_ID, {
      ...DEFAULT_SMS_KEYWORDS,
      skip: ['only-custom'],
    });

    await ensureSmsHelperStore(db, USER_ID);
    const settings = await getSmsHelperSettings(db, USER_ID);
    expect(settings!.skip).toEqual(['only-custom']);
  });
});
