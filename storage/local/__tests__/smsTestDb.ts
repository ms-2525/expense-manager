import type { AppDatabase } from '../dbWrite';

type Row = Record<string, unknown>;

export function createSmsTestDb() {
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
          parsingEnabled,
          liveNotificationsEnabled,
          updatedAt,
        ] = params as Array<string | number>;
        helperSettings.push({
          user_id: userId,
          expense_keywords_json: expense,
          income_keywords_json: income,
          skip_keywords_json: skip,
          currency_keywords_json: currency,
          merchant_keywords_json: merchant,
          balance_keywords_json: balance,
          exclude_account_numbers_json: exclude,
          parsing_enabled: parsingEnabled ?? 0,
          live_notifications_enabled: liveNotificationsEnabled ?? 0,
          updated_at: updatedAt,
        });
        return { changes: 1 };
      }

      if (sql.includes('UPDATE sms_helper_settings') && sql.includes('parsing_enabled')) {
        const [parsingEnabled, liveNotificationsEnabled, updatedAt, userId] =
          params as [number, number, string, string];
        const row = helperSettings.find((r) => r.user_id === userId);
        if (!row) return { changes: 0 };
        row.parsing_enabled = parsingEnabled;
        row.live_notifications_enabled = liveNotificationsEnabled;
        row.updated_at = updatedAt;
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

      if (
        sql.includes('DELETE FROM sms_fingerprint_state') &&
        sql.includes('fingerprint = ?') &&
        !sql.includes('state =')
      ) {
        const [userId, fingerprint] = params as [string, string];
        const idx = fingerprints.findIndex(
          (r) => r.user_id === userId && r.fingerprint === fingerprint,
        );
        if (idx < 0) return { changes: 0 };
        fingerprints.splice(idx, 1);
        return { changes: 1 };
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

