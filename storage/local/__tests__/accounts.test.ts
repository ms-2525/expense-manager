import * as fs from 'node:fs';
import * as path from 'node:path';
import { z } from 'zod';

import { displayToMinor } from '@/domain/money';

import {
  accountInputSchema,
  createAccount,
  getAccount,
  listAccounts,
  listAccountsIncludingArchived,
  updateAccount,
  type AccountInput,
} from '../accounts';
import type { AppDatabase } from '../db';

jest.mock('expo-crypto', () => {
  let n = 0;
  return {
    randomUUID: jest.fn(() => {
      n += 1;
      return `acct-id-${n}`;
    }),
  };
});

type Row = Record<string, unknown>;

const SYSTEM_TYPES = [
  { name: 'Bank', is_credit_card: 0 },
  { name: 'Cash', is_credit_card: 0 },
  { name: 'Wallet', is_credit_card: 0 },
  { name: 'Credit card', is_credit_card: 1 },
];

/** Minimal in-memory SQLite stand-in for accounts CRUD tests. */
function createMemoryDb() {
  const accounts: Row[] = [];
  const accountTypes: Row[] = SYSTEM_TYPES.map((t, i) => ({
    user_id: 'user-1',
    name: t.name,
    is_system: 1,
    is_credit_card: t.is_credit_card,
    sort_order: i,
    created_at: 't',
    updated_at: 't',
  }));

  const pausedTemplateSql: string[] = [];

  const db = {
    async execAsync(_sql: string): Promise<void> {
      return;
    },
    isInTransactionSync(): boolean {
      return false;
    },
    async getAllAsync<T>(sql: string, userId: string): Promise<T[]> {
      if (sql.includes('FROM accounts')) {
        const activeOnly = sql.includes('is_archived = 0');
        const mapped: Row[] = accounts
          .filter(
            (a) =>
              a.user_id === userId &&
              (!activeOnly || a.is_archived === 0),
          )
          .map((a) => {
            const typeRow = accountTypes.find(
              (t) => t.user_id === userId && t.name === a.type,
            );
            return {
              ...a,
              is_credit_card: typeRow?.is_credit_card ?? 0,
            };
          });
        mapped.sort((a, b) =>
          String(a.name).localeCompare(String(b.name), undefined, {
            sensitivity: 'base',
          }),
        );
        return mapped as T[];
      }
      return [] as T[];
    },

    async getFirstAsync<T>(
      sql: string,
      ...params: unknown[]
    ): Promise<T | null> {
      if (sql.includes('COUNT(*)')) {
        return { c: 0 } as T;
      }
      if (sql.includes('FROM account_types')) {
        const [userId, name] = params as [string, string];
        const row = accountTypes.find(
          (t) => t.user_id === userId && t.name === name,
        );
        return (row as T) ?? null;
      }
      // getAccount with join
      const [id, userId] = params as [string, string];
      const row = accounts.find((a) => a.id === id && a.user_id === userId);
      if (!row) return null;
      const typeRow = accountTypes.find(
        (t) => t.user_id === userId && t.name === row.type,
      );
      return {
        ...row,
        is_credit_card: typeRow?.is_credit_card ?? 0,
      } as T;
    },

    async runAsync(sql: string, ...params: unknown[]) {
      if (sql.startsWith('INSERT INTO accounts')) {
        const [
          id,
          userId,
          name,
          type,
          openingBalanceMinor,
          openingAsOfDate,
          creditLimitMinor,
          billingCycleDay,
          paymentDueDay,
          minimumBalanceMinor,
          colorHex,
          icon,
          sortOrder,
          createdAt,
          updatedAt,
        ] = params;

        const dup = accounts.some(
          (a) =>
            a.user_id === userId &&
            String(a.name).toLowerCase() === String(name).toLowerCase(),
        );
        if (dup) {
          throw new Error('UNIQUE constraint failed: idx_accounts_user_name');
        }

        accounts.push({
          id,
          user_id: userId,
          name,
          type,
          opening_balance_minor: openingBalanceMinor,
          opening_as_of_date: openingAsOfDate,
          credit_limit_minor: creditLimitMinor,
          billing_cycle_day: billingCycleDay,
          payment_due_day: paymentDueDay,
          minimum_balance_minor: minimumBalanceMinor,
          color_hex: colorHex,
          icon,
          sort_order: sortOrder,
          is_archived: 0,
          created_at: createdAt,
          updated_at: updatedAt,
        });
        return { changes: 1, lastInsertRowId: 0 };
      }

      if (sql.startsWith('UPDATE recurring_templates')) {
        pausedTemplateSql.push(sql);
        return { changes: 1, lastInsertRowId: 0 };
      }

      if (sql.startsWith('UPDATE accounts')) {
        const [
          name,
          type,
          openingBalanceMinor,
          openingAsOfDate,
          creditLimitMinor,
          billingCycleDay,
          paymentDueDay,
          minimumBalanceMinor,
          colorHex,
          icon,
          sortOrder,
          isArchived,
          updatedAt,
          accountId,
          userId,
        ] = params;

        const row = accounts.find(
          (a) => a.id === accountId && a.user_id === userId,
        );
        if (!row) return { changes: 0, lastInsertRowId: 0 };

        const dup = accounts.some(
          (a) =>
            a.id !== accountId &&
            a.user_id === userId &&
            String(a.name).toLowerCase() === String(name).toLowerCase(),
        );
        if (dup) {
          throw new Error('UNIQUE constraint failed: idx_accounts_user_name');
        }

        Object.assign(row, {
          name,
          type,
          opening_balance_minor: openingBalanceMinor,
          opening_as_of_date: openingAsOfDate,
          credit_limit_minor: creditLimitMinor,
          billing_cycle_day: billingCycleDay,
          payment_due_day: paymentDueDay,
          minimum_balance_minor: minimumBalanceMinor,
          color_hex: colorHex,
          icon,
          sort_order: sortOrder,
          is_archived: isArchived,
          updated_at: updatedAt,
        });
        return { changes: 1, lastInsertRowId: 0 };
      }

      throw new Error(`Unhandled SQL in mock: ${sql}`);
    },
  };

  return {
    db: db as unknown as AppDatabase,
    accounts,
    accountTypes,
    pausedTemplateSql,
  };
}

const baseBank: AccountInput = {
  name: 'HDFC Salary',
  type: 'Bank',
  openingBalanceMinor: displayToMinor('10000.50'),
  openingAsOfDate: '2026-07-01',
  icon: '🏦',
};

describe('deleteAccount cascade SQL', () => {
  it('deletes Account-wise masters and pauses templates instead of SET NULL into global uniques', () => {
    const src = fs.readFileSync(
      path.join(__dirname, '../accounts.ts'),
      'utf8',
    );
    expect(src).toContain('DELETE FROM cashback_rates');
    expect(src).toContain('DELETE FROM categories');
    expect(src).toContain('DELETE FROM subcategories');
    expect(src).toContain('SET is_active = 0');
    expect(src).not.toContain(
      'UPDATE categories SET account_id = NULL WHERE account_id',
    );
  });
});

describe('accountInputSchema', () => {
  it('accepts bank opening as integer minor units', () => {
    const parsed = accountInputSchema.parse(baseBank);
    expect(parsed.openingBalanceMinor).toBe(1000050);
  });

  it('accepts credit card positive outstanding and optional Phase C fields', () => {
    const parsed = accountInputSchema.parse({
      name: 'Axis Ace',
      type: 'Credit card',
      openingBalanceMinor: displayToMinor('12000.00'),
      openingAsOfDate: '2026-07-15',
      creditLimitMinor: displayToMinor('50000.00'),
      billingCycleDay: 15,
      paymentDueDay: 20, // grace days after statement
    });
    expect(parsed.openingBalanceMinor).toBe(1200000);
    expect(parsed.creditLimitMinor).toBe(5000000);
    expect(parsed.paymentDueDay).toBe(20);
  });

  it('accepts null type (blank)', () => {
    const parsed = accountInputSchema.parse({
      ...baseBank,
      type: null,
    });
    expect(parsed.type).toBeNull();
  });

  it('rejects invalid as-of date', () => {
    expect(() =>
      accountInputSchema.parse({
        ...baseBank,
        openingAsOfDate: '15-07-2026',
      }),
    ).toThrow(z.ZodError);
  });
});

describe('accounts storage CRUD', () => {
  const userId = 'user-1';

  it('create → list contains same opening minor units', async () => {
    const { db } = createMemoryDb();
    const created = await createAccount(db, userId, baseBank);
    const listed = await listAccounts(db, userId);

    expect(listed).toHaveLength(1);
    expect(listed[0].id).toBe(created.id);
    expect(listed[0].openingBalanceMinor).toBe(1000050);
    expect(listed[0].openingAsOfDate).toBe('2026-07-01');
    expect(listed[0].type).toBe('Bank');
    expect(listed[0].isCreditCard).toBe(false);
    expect(listed[0].icon).toBe('🏦');
  });

  it('stores card opening as positive outstanding (no sign flip)', async () => {
    const { db } = createMemoryDb();
    const created = await createAccount(db, userId, {
      name: 'ICICI Amazon',
      type: 'Credit card',
      openingBalanceMinor: 1200000,
      openingAsOfDate: '2026-07-01',
      creditLimitMinor: 2000000,
      billingCycleDay: 12,
      paymentDueDay: 18, // grace days
    });

    const row = await getAccount(db, userId, created.id);
    expect(row?.openingBalanceMinor).toBe(1200000);
    expect(row?.openingBalanceMinor).toBeGreaterThan(0);
    expect(row?.creditLimitMinor).toBe(2000000);
    expect(row?.billingCycleDay).toBe(12);
    expect(row?.paymentDueDay).toBe(18);
    expect(row?.isCreditCard).toBe(true);
  });

  it('rejects card-only fields on non-card types at write time', async () => {
    const { db } = createMemoryDb();
    await expect(
      createAccount(db, userId, {
        ...baseBank,
        creditLimitMinor: 1000,
      }),
    ).rejects.toThrow(/credit limit/i);
  });

  it('stores minimum balance on non-card accounts', async () => {
    const { db } = createMemoryDb();
    const created = await createAccount(db, userId, {
      ...baseBank,
      minimumBalanceMinor: 250000,
    });

    const row = await getAccount(db, userId, created.id);
    expect(row?.minimumBalanceMinor).toBe(250000);
    expect(row?.creditLimitMinor).toBeNull();
  });

  it('rejects negative minimum balance at write time', async () => {
    const { db } = createMemoryDb();
    await expect(
      createAccount(db, userId, {
        ...baseBank,
        minimumBalanceMinor: -100,
      }),
    ).rejects.toThrow(/minimum balance/i);
  });

  it('rejects minimum balance on credit cards at write time', async () => {
    const { db } = createMemoryDb();
    await expect(
      createAccount(db, userId, {
        name: 'ICICI Amazon',
        type: 'Credit card',
        openingBalanceMinor: 1200000,
        openingAsOfDate: '2026-07-01',
        minimumBalanceMinor: 250000,
      }),
    ).rejects.toThrow(/minimum balance/i);
  });

  it('switching card → bank clears card fields and keeps minimum floor', async () => {
    const { db } = createMemoryDb();
    const created = await createAccount(db, userId, {
      name: 'ICICI Amazon',
      type: 'Credit card',
      openingBalanceMinor: 1200000,
      openingAsOfDate: '2026-07-01',
      creditLimitMinor: 2000000,
      billingCycleDay: 12,
      paymentDueDay: 18,
    });

    const updated = await updateAccount(db, userId, created.id, {
      ...baseBank,
      name: 'ICICI Amazon',
      minimumBalanceMinor: 250000,
    });

    expect(updated.isCreditCard).toBe(false);
    expect(updated.creditLimitMinor).toBeNull();
    expect(updated.minimumBalanceMinor).toBe(250000);
  });

  it('update name / opening → re-read matches', async () => {
    const { db } = createMemoryDb();
    const created = await createAccount(db, userId, baseBank);

    const updated = await updateAccount(db, userId, created.id, {
      ...baseBank,
      name: 'HDFC Primary',
      openingBalanceMinor: displayToMinor('250.00'),
      openingAsOfDate: '2026-07-20',
    });

    expect(updated.name).toBe('HDFC Primary');
    expect(updated.openingBalanceMinor).toBe(25000);
    expect(updated.openingAsOfDate).toBe('2026-07-20');

    const again = await getAccount(db, userId, created.id);
    expect(again).toEqual(updated);
  });

  it('update without sortOrder preserves list position (form save path)', async () => {
    const { db } = createMemoryDb();
    const created = await createAccount(db, userId, {
      ...baseBank,
      sortOrder: 7,
    });
    expect(created.sortOrder).toBe(7);

    // Same shape as buildAccountInput — no sortOrder field.
    const updated = await updateAccount(db, userId, created.id, {
      name: 'HDFC Primary',
      type: baseBank.type,
      openingBalanceMinor: baseBank.openingBalanceMinor,
      openingAsOfDate: baseBank.openingAsOfDate,
      icon: baseBank.icon,
    });

    expect(updated.sortOrder).toBe(7);
    expect(updated.name).toBe('HDFC Primary');
  });

  it('update can set sortOrder when provided explicitly', async () => {
    const { db } = createMemoryDb();
    const created = await createAccount(db, userId, {
      ...baseBank,
      sortOrder: 1,
    });

    const updated = await updateAccount(db, userId, created.id, {
      ...baseBank,
      sortOrder: 3,
    });
    expect(updated.sortOrder).toBe(3);
  });

  it('rejects duplicate names for the same user', async () => {
    const { db } = createMemoryDb();
    await createAccount(db, userId, baseBank);
    await expect(
      createAccount(db, userId, { ...baseBank, name: 'hdfc salary' }),
    ).rejects.toThrow(/already exists/i);
  });

  it('creates cash and wallet types with display names', async () => {
    const { db } = createMemoryDb();
    await createAccount(db, userId, {
      name: 'Pocket',
      type: 'Cash',
      openingBalanceMinor: 50000,
      openingAsOfDate: '2026-07-01',
    });
    await createAccount(db, userId, {
      name: 'Paytm',
      type: 'Wallet',
      openingBalanceMinor: 0,
      openingAsOfDate: '2026-07-01',
    });
    const listed = await listAccounts(db, userId);
    expect(listed.map((a) => a.type).sort()).toEqual(['Cash', 'Wallet']);
  });

  it('allows blank type (null)', async () => {
    const { db } = createMemoryDb();
    const created = await createAccount(db, userId, {
      name: 'Misc',
      type: null,
      openingBalanceMinor: 100,
      openingAsOfDate: '2026-07-01',
    });
    expect(created.type).toBeNull();
    expect(created.isCreditCard).toBe(false);
  });

  it('archive hides from listAccounts and pauses templates; unarchive stays paused', async () => {
    const { db, pausedTemplateSql } = createMemoryDb();
    const created = await createAccount(db, userId, baseBank);

    const archived = await updateAccount(db, userId, created.id, {
      ...baseBank,
      isArchived: true,
    });
    expect(archived.isArchived).toBe(true);
    expect(await listAccounts(db, userId)).toHaveLength(0);
    expect(await listAccountsIncludingArchived(db, userId)).toHaveLength(1);
    expect(pausedTemplateSql).toHaveLength(1);

    const live = await updateAccount(db, userId, created.id, {
      ...baseBank,
      isArchived: false,
    });
    expect(live.isArchived).toBe(false);
    expect(await listAccounts(db, userId)).toHaveLength(1);
    expect(pausedTemplateSql).toHaveLength(1);
  });
});
