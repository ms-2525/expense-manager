/**
 * F6 — Payee delete nulls txs + templates then removes the payee.
 * Cashback rates: create, list, delete, reject duplicate percent.
 */

import {
  createCashbackRate,
  deleteCashbackRate,
  listCashbackRates,
} from '../cashbackRates';
import type { AppDatabase } from '../dbWrite';
import { createPayee, deletePayee, listPayees } from '../payees';

jest.mock('../dbWrite', () => ({
  runDbWrite: async <T>(task: () => Promise<T>) => task(),
  runDbWriteOrInTxn: async (_db: unknown, task: () => Promise<unknown>) =>
    task(),
  withDbTransaction: async (_db: unknown, task: () => Promise<void>) => {
    await task();
  },
}));

let mockIdSeq = 0;
jest.mock('../ids', () => ({
  newId: () => {
    mockIdSeq += 1;
    return `id-${mockIdSeq}`;
  },
  nowIso: () => '2026-08-20T00:00:00.000Z',
}));

type Row = Record<string, unknown>;

function createMemoryDb() {
  const payees: Row[] = [];
  const cashbackRates: Row[] = [];
  const transactions: Row[] = [
    {
      id: 'tx-cafe',
      user_id: 'user-1',
      payee_id: 'payee-keep-seed',
      updated_at: 't',
    },
    {
      id: 'tx-other',
      user_id: 'user-1',
      payee_id: 'payee-other',
      updated_at: 't',
    },
  ];
  const recurringTemplates: Row[] = [
    {
      id: 'tmpl-rent',
      user_id: 'user-1',
      payee_id: 'payee-keep-seed',
      updated_at: 't',
    },
    {
      id: 'tmpl-other',
      user_id: 'user-1',
      payee_id: 'payee-other',
      updated_at: 't',
    },
  ];

  payees.push(
    {
      id: 'payee-keep-seed',
      user_id: 'user-1',
      name: 'Cafe',
      account_id: null,
      icon: null,
      sort_order: 0,
    },
    {
      id: 'payee-other',
      user_id: 'user-1',
      name: 'Landlord',
      account_id: null,
      icon: null,
      sort_order: 1,
    },
  );
  const payeeAliases: Row[] = [
    {
      id: 'al-keep',
      user_id: 'user-1',
      payee_id: 'payee-keep-seed',
      alias: 'APL',
      sort_order: 0,
    },
    {
      id: 'al-other',
      user_id: 'user-1',
      payee_id: 'payee-other',
      alias: 'HDB',
      sort_order: 0,
    },
  ];

  const db = {
    async getAllAsync<T>(sql: string, ...params: unknown[]): Promise<T[]> {
      if (sql.includes('FROM payee_aliases')) {
        const userId = params[0] as string;
        return payeeAliases.filter(
          (a) => a.user_id === userId,
        ) as T[];
      }
      if (sql.includes('FROM payees')) {
        const userId = params[0] as string;
        return payees
          .filter((p) => p.user_id === userId && p.account_id === null)
          .sort(
            (a, b) =>
              Number(a.sort_order) - Number(b.sort_order) ||
              String(a.name).localeCompare(String(b.name), undefined, {
                sensitivity: 'base',
              }),
          ) as T[];
      }
      if (sql.includes('FROM cashback_rates')) {
        const userId = params[0] as string;
        return cashbackRates
          .filter((r) => r.user_id === userId && r.account_id === null)
          .sort(
            (a, b) =>
              Number(a.sort_order) - Number(b.sort_order) ||
              Number(a.percent_bp) - Number(b.percent_bp),
          ) as T[];
      }
      return [] as T[];
    },
    async getFirstAsync<T>(
      sql: string,
      ...params: unknown[]
    ): Promise<T | null> {
      if (sql.includes('FROM payees')) {
        const [userId, id] = params as [string, string];
        return (
          (payees.find((p) => p.user_id === userId && p.id === id) as T) ?? null
        );
      }
      if (sql.includes('FROM cashback_rates')) {
        const [userId, id] = params as [string, string];
        return (
          (cashbackRates.find(
            (r) => r.user_id === userId && r.id === id,
          ) as T) ?? null
        );
      }
      if (sql.includes('COUNT(*)') && sql.includes('FROM transactions')) {
        const [userId, payeeId] = params as [string, string];
        return {
          c: transactions.filter(
            (t) => t.user_id === userId && t.payee_id === payeeId,
          ).length,
        } as T;
      }
      return null;
    },
    async runAsync(sql: string, ...params: unknown[]) {
      if (sql.startsWith('INSERT INTO payees')) {
        const [
          id,
          userId,
          name,
          accountId,
          icon,
          sortOrder,
          createdAt,
          updatedAt,
        ] = params as [
          string,
          string,
          string,
          string | null,
          string | null,
          number,
          string,
          string,
        ];
        payees.push({
          id,
          user_id: userId,
          name,
          account_id: accountId,
          icon,
          sort_order: sortOrder,
          created_at: createdAt,
          updated_at: updatedAt,
        });
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('INSERT INTO cashback_rates')) {
        const [
          id,
          userId,
          percentBp,
          accountId,
          sortOrder,
          createdAt,
          updatedAt,
        ] = params as [
          string,
          string,
          number,
          string | null,
          number,
          string,
          string,
        ];
        const dup = cashbackRates.some(
          (r) =>
            r.user_id === userId &&
            r.percent_bp === percentBp &&
            r.account_id === accountId,
        );
        if (dup) {
          throw new Error(
            'UNIQUE constraint failed: cashback_rates.percent_bp',
          );
        }
        cashbackRates.push({
          id,
          user_id: userId,
          percent_bp: percentBp,
          account_id: accountId,
          sort_order: sortOrder,
          created_at: createdAt,
          updated_at: updatedAt,
        });
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('UPDATE transactions SET payee_id = NULL')) {
        const [, userId, payeeId] = params as [string, string, string];
        for (const row of transactions) {
          if (row.user_id === userId && row.payee_id === payeeId) {
            row.payee_id = null;
            row.updated_at = params[0];
          }
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('UPDATE recurring_templates SET payee_id = NULL')) {
        const [, userId, payeeId] = params as [string, string, string];
        for (const row of recurringTemplates) {
          if (row.user_id === userId && row.payee_id === payeeId) {
            row.payee_id = null;
            row.updated_at = params[0];
          }
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('DELETE FROM payees')) {
        const [userId, id] = params as [string, string];
        const idx = payees.findIndex((p) => p.user_id === userId && p.id === id);
        if (idx >= 0) payees.splice(idx, 1);
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('DELETE FROM payee_aliases')) {
        const [userId, payeeId] = params as [string, string];
        for (let i = payeeAliases.length - 1; i >= 0; i -= 1) {
          if (
            payeeAliases[i]!.user_id === userId &&
            payeeAliases[i]!.payee_id === payeeId
          ) {
            payeeAliases.splice(i, 1);
          }
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('DELETE FROM cashback_rates')) {
        const [userId, id] = params as [string, string];
        const idx = cashbackRates.findIndex(
          (r) => r.user_id === userId && r.id === id,
        );
        if (idx >= 0) cashbackRates.splice(idx, 1);
        return { changes: 1, lastInsertRowId: 0 };
      }
      return { changes: 0, lastInsertRowId: 0 };
    },
  };

  return {
    db: db as unknown as AppDatabase,
    transactions,
    recurringTemplates,
    payees,
    payeeAliases,
  };
}

describe('payee delete cascade (F6)', () => {
  beforeEach(() => {
    mockIdSeq = 0;
  });

  it('nulls payee_id on transactions and templates, then removes the payee', async () => {
    const { db, transactions, recurringTemplates } = createMemoryDb();
    await deletePayee(db, 'user-1', 'payee-keep-seed');

    expect(transactions.find((t) => t.id === 'tx-cafe')!.payee_id).toBeNull();
    expect(
      recurringTemplates.find((t) => t.id === 'tmpl-rent')!.payee_id,
    ).toBeNull();
    expect(transactions.find((t) => t.id === 'tx-other')!.payee_id).toBe(
      'payee-other',
    );
    expect(recurringTemplates.find((t) => t.id === 'tmpl-other')!.payee_id).toBe(
      'payee-other',
    );

    const left = await listPayees(db, 'user-1');
    expect(left.map((p) => p.id)).toEqual(['payee-other']);
  });

  it('deletePayee removes only that payee aliases', async () => {
    const { db, payeeAliases } = createMemoryDb();
    await deletePayee(db, 'user-1', 'payee-keep-seed');

    expect(payeeAliases.map((a) => a.payee_id)).toEqual(['payee-other']);
  });

  it('createPayee still works after a delete', async () => {
    const { db } = createMemoryDb();
    await deletePayee(db, 'user-1', 'payee-keep-seed');
    const created = await createPayee(db, 'user-1', { name: 'Swiggy', icon: null });
    expect(created.name).toBe('Swiggy');
    const listed = await listPayees(db, 'user-1');
    expect(listed.map((p) => p.name)).toEqual(['Landlord', 'Swiggy']);
  });
});

describe('cashback rate CRUD (F6)', () => {
  beforeEach(() => {
    mockIdSeq = 0;
  });

  it('creates, lists, deletes, and rejects a duplicate percent', async () => {
    const { db } = createMemoryDb();
    const created = await createCashbackRate(db, 'user-1', { percentBp: 150 });
    expect(created.percentBp).toBe(150);

    const listed = await listCashbackRates(db, 'user-1');
    expect(listed).toHaveLength(1);
    expect(listed[0]!.percentBp).toBe(150);

    await expect(
      createCashbackRate(db, 'user-1', { percent: '1.5' }),
    ).rejects.toThrow(/1\.5% already exists/i);

    await deleteCashbackRate(db, 'user-1', created.id);
    expect(await listCashbackRates(db, 'user-1')).toHaveLength(0);
  });

  it('rejects 0%', async () => {
    const { db } = createMemoryDb();
    await expect(
      createCashbackRate(db, 'user-1', { percentBp: 0 }),
    ).rejects.toThrow(/greater than 0/i);
  });
});
