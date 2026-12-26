/**
 * Saved bank days travel with a full backup. Transactions come back too.
 */

import { SCHEMA_VERSION, type AppDatabase } from '@/storage/local';

import { commitRestore } from '../commitRestore';
import { RESTORE_ORPHAN_MESSAGE } from '../restoreIntegrity';
import { findBackupIntegrityProblem } from '../restoreIntegrity';
import { serializeBackup } from '../serializeBackup';

jest.mock('expo-crypto', () => ({
  randomUUID: jest.fn(() => 'uuid-test'),
}));

jest.mock('@/storage/mode/dataMode', () => ({
  setDataMode: jest.fn(async () => undefined),
}));

jest.mock('@/storage/local', () => {
  const actual = jest.requireActual('@/storage/local/schema') as {
    SCHEMA_VERSION: number;
  };
  return {
    SCHEMA_VERSION: actual.SCHEMA_VERSION,
    runDbWrite: async <T>(task: () => Promise<T>) => task(),
    withDbTransaction: async (_db: unknown, task: () => Promise<void>) => {
      await task();
    },
    clearAllPaints: jest.fn(),
  };
});

type Row = Record<string, unknown>;

function createTableStore(seed: Record<string, Row[]>) {
  const store: Record<string, Row[]> = Object.fromEntries(
    Object.entries(seed).map(([key, rows]) => [key, rows.map((row) => ({ ...row }))]),
  );
  const db = {
    isInTransactionSync: () => false,
    execAsync: jest.fn(async () => undefined),
    getFirstAsync: jest.fn(async () => null),
    getAllAsync: jest.fn(async (sql: string, ...params: unknown[]) => {
      if (sql.includes('PRAGMA foreign_key_check')) return [];
      const match = sql.match(/FROM\s+(\w+)/i);
      if (!match) return [];
      const rows = store[match[1]!] ?? [];
      if (sql.includes('WHERE id = ?')) {
        return rows.filter((row) => row.id === params[0]);
      }
      if (sql.includes('WHERE user_id = ?')) {
        return rows.filter((row) => row.user_id === params[0]);
      }
      return rows;
    }),
    runAsync: jest.fn(async (sql: string, ...params: unknown[]) => {
      if (sql.startsWith('DELETE FROM')) {
        const match = sql.match(/DELETE FROM (\w+)/i);
        const table = match?.[1];
        if (!table) return { changes: 0, lastInsertRowId: 0 };
        const userId = params[0];
        store[table] = (store[table] ?? []).filter((row) => row.user_id !== userId);
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('INSERT INTO')) {
        const match = sql.match(/INSERT INTO (\w+) \(([^)]+)\)/);
        if (!match) return { changes: 0, lastInsertRowId: 0 };
        const table = match[1]!;
        const cols = match[2]!.split(',').map((part) => part.trim());
        const row: Row = {};
        cols.forEach((col, index) => {
          row[col] = params[index];
        });
        if (!store[table]) store[table] = [];
        store[table].push(row);
        return { changes: 1, lastInsertRowId: 0 };
      }
      return { changes: 1, lastInsertRowId: 0 };
    }),
  };
  return { db: db as unknown as AppDatabase, store };
}

const deviceUser = 'user-1';

function seed() {
  return createTableStore({
    user_profile: [
      {
        id: deviceUser,
        data_mode: 'offline',
        currency_symbol: '₹',
        currency_code: 'INR',
        fy_start_month: 4,
        date_display_format: 'DD-MM-YYYY',
        amount_display_format: 'indian',
        time_display_format: '24h',
        pin_hash: 'secret',
        lifetime_creates_used: 1,
        lifetime_creates_limit: 100,
        plan_tier: 'free',
        created_at: 't',
        updated_at: 't',
      },
    ],
    account_types: [
      {
        user_id: deviceUser,
        name: 'Bank',
        is_system: 0,
        is_credit_card: 0,
        sort_order: 0,
        created_at: 't',
        updated_at: 't',
      },
    ],
    accounts: [
      {
        id: 'acc-1',
        user_id: deviceUser,
        name: 'HDFC',
        type: 'Bank',
        opening_balance_minor: 4_000_000,
        opening_as_of_date: '2026-08-01',
        is_archived: 0,
        created_at: 't',
        updated_at: 't',
      },
    ],
    transactions: [
      {
        id: 'txn-1',
        user_id: deviceUser,
        type: 'expense',
        is_reconciled: 1,
        expense_amount_minor: 100,
      },
    ],
    bank_check_days: [
      {
        id: 'day-1',
        user_id: deviceUser,
        account_id: 'acc-1',
        check_date: '2026-08-31',
        amount_minor: 4_620_000,
        created_at: 't',
        updated_at: 't',
      },
    ],
  });
}

describe('bank check full backup', () => {
  it('restores the saved day and the reconciled transaction', async () => {
    const { db, store } = seed();
    const file = await serializeBackup(db, deviceUser, new Date('2026-09-01T00:00:00.000Z'));
    expect(file.schemaVersion).toBe(SCHEMA_VERSION);
    expect(file.tables.bank_check_days).toEqual([
      {
        id: 'day-1',
        user_id: deviceUser,
        account_id: 'acc-1',
        check_date: '2026-08-31',
        amount_minor: 4_620_000,
        created_at: 't',
        updated_at: 't',
      },
    ]);
    expect(file.tables.user_profile?.[0]?.pin_hash).toBeNull();

    store.bank_check_days = [];
    store.transactions = [];
    await commitRestore(db, deviceUser, file);

    expect(store.bank_check_days).toEqual([
      expect.objectContaining({
        id: 'day-1',
        user_id: deviceUser,
        account_id: 'acc-1',
        check_date: '2026-08-31',
        amount_minor: 4_620_000,
      }),
    ]);
    expect(store.transactions).toEqual([
      expect.objectContaining({ id: 'txn-1', is_reconciled: 1 }),
    ]);
  });

  it('refuses a bank day whose account is not in the file', () => {
    const problem = findBackupIntegrityProblem({
      user_profile: [{ id: deviceUser }],
      bank_check_days: [
        {
          id: 'day-1',
          user_id: deviceUser,
          account_id: 'missing',
          check_date: '2026-08-31',
          amount_minor: 1,
        },
      ],
    });
    expect(problem).toBe(RESTORE_ORPHAN_MESSAGE);
  });

  it('accepts an older backup that has no bank-check table', () => {
    expect(
      findBackupIntegrityProblem({
        user_profile: [{ id: deviceUser }],
      }),
    ).toBeNull();
  });
});
