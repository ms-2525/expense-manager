import {
  createAccountType,
  deleteAccountType,
  ensureSystemAccountTypes,
  LEGACY_ACCOUNT_TYPE_CODES,
  listAccountTypes,
  reorderAccountTypes,
  sortAccountTypesAlphabetically,
  SYSTEM_ACCOUNT_TYPE_NAMES,
  updateAccountType,
} from '../accountTypes';
import type { AppDatabase } from '../db';

jest.mock('expo-crypto', () => {
  let n = 0;
  return {
    randomUUID: jest.fn(() => {
      n += 1;
      return `id-${n}`;
    }),
  };
});

type TypeRow = {
  user_id: string;
  name: string;
  is_system: number;
  is_credit_card: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

type AccountRow = {
  user_id: string;
  type: string | null;
  credit_limit_minor: number | null;
  billing_cycle_day: number | null;
  payment_due_day: number | null;
  minimum_balance_minor?: number | null;
  updated_at?: string;
};

function createMemoryDb() {
  const types: TypeRow[] = [];
  const accounts: AccountRow[] = [];
  let inTransaction = false;

  const db = {
    isInTransactionSync() {
      return inTransaction;
    },

    async execAsync(sql: string) {
      const normalized = sql.trim().toUpperCase();
      if (normalized.startsWith('BEGIN')) {
        inTransaction = true;
        return;
      }
      if (normalized === 'COMMIT') {
        inTransaction = false;
        return;
      }
      if (normalized === 'ROLLBACK') {
        if (!inTransaction) {
          throw new Error('cannot rollback - no transaction is active');
        }
        inTransaction = false;
      }
    },

    async getAllAsync<T>(sql: string, userId?: string): Promise<T[]> {
      if (sql.includes('FROM account_types')) {
        return types
          .filter((t) => t.user_id === userId)
          .sort(
            (a, b) =>
              a.sort_order - b.sort_order ||
              a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
          ) as T[];
      }
      return [] as T[];
    },

    async getFirstAsync<T>(
      sql: string,
      ...params: unknown[]
    ): Promise<T | null> {
      if (sql.includes('COUNT(*)')) {
        const [userId] = params as [string];
        return {
          c: types.filter((t) => t.user_id === userId).length,
        } as T;
      }
      if (sql.includes('FROM account_types')) {
        const [userId, name] = params as [string, string];
        const row = types.find((t) => t.user_id === userId && t.name === name);
        return (row as T) ?? null;
      }
      return null;
    },

    async runAsync(sql: string, ...params: unknown[]) {
      if (sql.startsWith('INSERT INTO account_types')) {
        // ensureSystem / create: (?, ?, 1|0, ?, ?, ?, ?) → userId, name, isCard, sort, created, updated
        // rename path: (?, ?, ?, ?, ?, ?, ?) → userId, name, isSystem, isCard, sort, created, updated
        const userId = params[0] as string;
        const name = params[1] as string;
        let isSystem: number;
        let isCreditCard: number;
        let sortOrder: number;
        let createdAt: string;
        let updatedAt: string;
        if (params.length === 6) {
          isSystem = sql.includes(', 1, ?') ? 1 : 0;
          isCreditCard = params[2] as number;
          sortOrder = params[3] as number;
          createdAt = params[4] as string;
          updatedAt = params[5] as string;
        } else {
          isSystem = params[2] as number;
          isCreditCard = params[3] as number;
          sortOrder = params[4] as number;
          createdAt = params[5] as string;
          updatedAt = params[6] as string;
        }
        const dup = types.some(
          (t) =>
            t.user_id === userId &&
            t.name.toLowerCase() === name.toLowerCase(),
        );
        if (dup) {
          throw new Error('UNIQUE constraint failed');
        }
        types.push({
          user_id: userId,
          name,
          is_system: isSystem,
          is_credit_card: isCreditCard,
          sort_order: sortOrder,
          created_at: createdAt,
          updated_at: updatedAt,
        });
        return { changes: 1, lastInsertRowId: 0 };
      }

      if (sql.includes('UPDATE accounts SET') && sql.includes('type = NULL')) {
        const [, userId, name] = params as [string, string, string];
        for (const a of accounts) {
          if (a.user_id === userId && a.type === name) {
            a.type = null;
            a.credit_limit_minor = null;
            a.billing_cycle_day = null;
            a.payment_due_day = null;
          }
        }
        return { changes: 1, lastInsertRowId: 0 };
      }

      if (
        sql.includes('UPDATE accounts SET') &&
        sql.includes('minimum_balance_minor = NULL')
      ) {
        const [, userId, typeName] = params as [string, string, string];
        for (const a of accounts) {
          if (a.user_id === userId && a.type === typeName) {
            a.minimum_balance_minor = null;
          }
        }
        return { changes: 1, lastInsertRowId: 0 };
      }

      if (
        sql.includes('UPDATE accounts SET') &&
        sql.includes('credit_limit_minor = NULL')
      ) {
        const [, userId, typeName] = params as [string, string, string];
        for (const a of accounts) {
          if (a.user_id === userId && a.type === typeName) {
            a.credit_limit_minor = null;
            a.billing_cycle_day = null;
            a.payment_due_day = null;
          }
        }
        return { changes: 1, lastInsertRowId: 0 };
      }

      if (sql.includes('UPDATE accounts SET type = ?')) {
        const [nextName, , userId, oldName] = params as [
          string,
          string,
          string,
          string,
        ];
        for (const a of accounts) {
          if (a.user_id === userId && a.type === oldName) {
            a.type = nextName;
          }
        }
        return { changes: 1, lastInsertRowId: 0 };
      }

      // Bulk reorder: CASE name WHEN ? THEN ? … WHERE user_id = ? AND name IN (…)
      // params: (name, order)×n, userId, name×n  → length = 3n + 1
      if (
        sql.includes('UPDATE account_types') &&
        sql.includes('CASE name') &&
        sql.includes('sort_order')
      ) {
        const n = (params.length - 1) / 3;
        if (!Number.isInteger(n) || n < 1) {
          throw new Error(`Bad reorder param count: ${params.length}`);
        }
        const userId = params[n * 2] as string;
        for (let i = 0; i < n; i++) {
          const name = params[i * 2] as string;
          const sortOrder = params[i * 2 + 1] as number;
          const row = types.find((t) => t.user_id === userId && t.name === name);
          if (row) {
            row.sort_order = sortOrder;
          }
        }
        return { changes: n, lastInsertRowId: 0 };
      }

      if (sql.startsWith('UPDATE account_types SET sort_order')) {
        const [sortOrder, userId, name] = params as [number, string, string];
        const row = types.find((t) => t.user_id === userId && t.name === name);
        if (row) {
          row.sort_order = sortOrder;
        }
        return { changes: row ? 1 : 0, lastInsertRowId: 0 };
      }

      if (
        sql.startsWith('UPDATE account_types SET is_credit_card') ||
        sql.startsWith('UPDATE account_types SET')
      ) {
        // Card flag only: (isCard, userId, name) or legacy (isCard, updatedAt, userId, name)
        if (params.length === 3) {
          const [isCard, userId, name] = params as [number, string, string];
          const row = types.find((t) => t.user_id === userId && t.name === name);
          if (row) {
            row.is_credit_card = isCard;
          }
          return { changes: row ? 1 : 0, lastInsertRowId: 0 };
        }
        const [isCard, , userId, name] = params as [
          number,
          string,
          string,
          string,
        ];
        const row = types.find((t) => t.user_id === userId && t.name === name);
        if (row) {
          row.is_credit_card = isCard;
        }
        return { changes: row ? 1 : 0, lastInsertRowId: 0 };
      }

      if (sql.startsWith('DELETE FROM account_types')) {
        const [userId, name] = params as [string, string];
        const idx = types.findIndex(
          (t) => t.user_id === userId && t.name === name,
        );
        if (idx >= 0) types.splice(idx, 1);
        return { changes: idx >= 0 ? 1 : 0, lastInsertRowId: 0 };
      }

      throw new Error(`Unhandled SQL: ${sql}`);
    },

    async withTransactionAsync(fn: () => Promise<void>) {
      await fn();
    },
  };

  return {
    db: db as unknown as AppDatabase,
    types,
    accounts,
  };
}

describe('LEGACY_ACCOUNT_TYPE_CODES', () => {
  it('maps old enum codes to seed display names', () => {
    expect(LEGACY_ACCOUNT_TYPE_CODES.bank).toBe('Bank');
    expect(LEGACY_ACCOUNT_TYPE_CODES.credit_card).toBe('Credit card');
    expect(SYSTEM_ACCOUNT_TYPE_NAMES).toEqual([
      'Bank',
      'Cash',
      'Wallet',
      'Credit card',
    ]);
  });
});

describe('account types CRUD', () => {
  const userId = 'user-1';

  it('ensureSystemAccountTypes seeds four system rows once', async () => {
    const { db, types } = createMemoryDb();
    await ensureSystemAccountTypes(db, userId);
    expect(types).toHaveLength(4);
    expect(types.map((t) => t.name)).toEqual([...SYSTEM_ACCOUNT_TYPE_NAMES]);
    expect(types.find((t) => t.name === 'Credit card')?.is_credit_card).toBe(1);
    await ensureSystemAccountTypes(db, userId);
    expect(types).toHaveLength(4);
  });

  it('create appends at max sort_order + 1', async () => {
    const { db } = createMemoryDb();
    await ensureSystemAccountTypes(db, userId);
    const created = await createAccountType(db, userId, {
      name: 'Investment',
      isCreditCard: false,
    });
    expect(created.name).toBe('Investment');
    expect(created.isSystem).toBe(false);
    expect(created.sortOrder).toBe(4);
  });

  it('delete non-system clears accounts.type and card fields', async () => {
    const { db, accounts } = createMemoryDb();
    await ensureSystemAccountTypes(db, userId);
    await createAccountType(db, userId, {
      name: 'Loan',
      isCreditCard: true,
    });
    accounts.push({
      user_id: userId,
      type: 'Loan',
      credit_limit_minor: 5000,
      billing_cycle_day: 10,
      payment_due_day: 20,
    });

    await deleteAccountType(db, userId, 'Loan');
    const listed = await listAccountTypes(db, userId);
    expect(listed.find((t) => t.name === 'Loan')).toBeUndefined();
    expect(accounts[0].type).toBeNull();
    expect(accounts[0].credit_limit_minor).toBeNull();
  });

  it('cannot delete system types', async () => {
    const { db } = createMemoryDb();
    await ensureSystemAccountTypes(db, userId);
    await expect(deleteAccountType(db, userId, 'Bank')).rejects.toThrow(
      /system/i,
    );
  });

  it('rename cascades accounts.type', async () => {
    const { db, accounts } = createMemoryDb();
    await ensureSystemAccountTypes(db, userId);
    await createAccountType(db, userId, { name: 'Broker', isCreditCard: false });
    accounts.push({
      user_id: userId,
      type: 'Broker',
      credit_limit_minor: null,
      billing_cycle_day: null,
      payment_due_day: null,
    });

    await updateAccountType(db, userId, 'Broker', { name: 'Brokerage' });
    expect(accounts[0].type).toBe('Brokerage');
    const listed = await listAccountTypes(db, userId);
    expect(listed.map((t) => t.name)).toContain('Brokerage');
    expect(listed.map((t) => t.name)).not.toContain('Broker');
  });

  it('flip to card-kind clears minimum balance on those accounts', async () => {
    const { db, accounts } = createMemoryDb();
    await ensureSystemAccountTypes(db, userId);
    await createAccountType(db, userId, { name: 'Broker', isCreditCard: false });
    accounts.push({
      user_id: userId,
      type: 'Broker',
      credit_limit_minor: null,
      billing_cycle_day: null,
      payment_due_day: null,
      minimum_balance_minor: 250000,
    });

    await updateAccountType(db, userId, 'Broker', { isCreditCard: true });
    expect(accounts[0].minimum_balance_minor).toBeNull();
  });

  it('A→Z one-shot rewrites sort_order', async () => {
    const { db } = createMemoryDb();
    await ensureSystemAccountTypes(db, userId);
    const sorted = await sortAccountTypesAlphabetically(db, userId, 'asc');
    expect(sorted.map((t) => t.name)).toEqual([
      'Bank',
      'Cash',
      'Credit card',
      'Wallet',
    ]);
    expect(sorted.map((t) => t.sortOrder)).toEqual([0, 1, 2, 3]);
  });

  it('Z→A one-shot rewrites sort_order', async () => {
    const { db } = createMemoryDb();
    await ensureSystemAccountTypes(db, userId);
    const sorted = await sortAccountTypesAlphabetically(db, userId, 'desc');
    expect(sorted.map((t) => t.name)).toEqual([
      'Wallet',
      'Credit card',
      'Cash',
      'Bank',
    ]);
  });

  it('reorderAccountTypes persists drag order', async () => {
    const { db } = createMemoryDb();
    await ensureSystemAccountTypes(db, userId);
    await reorderAccountTypes(db, userId, [
      'Wallet',
      'Bank',
      'Cash',
      'Credit card',
    ]);
    const listed = await listAccountTypes(db, userId);
    expect(listed.map((t) => t.name)).toEqual([
      'Wallet',
      'Bank',
      'Cash',
      'Credit card',
    ]);
    expect(listed.map((t) => t.sortOrder)).toEqual([0, 1, 2, 3]);
  });
});
