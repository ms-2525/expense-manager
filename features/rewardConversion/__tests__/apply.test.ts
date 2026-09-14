/**
 * Apply to existing — count + one-write restamp.
 *
 * Fake DB records every SQL string, so the shared WHERE is asserted directly
 * (primary-account columns, never `account_id`), templates are proven
 * untouched, and the paint invalidation fires exactly once.
 */

import { invalidatePaintsForAccounts } from '@/storage/local/paintInvalidation';
import type { AppDatabase } from '@/storage/local/dbWrite';

import {
  applyRewardPointValueToExisting,
  countCashbackTxnsForAccount,
} from '../storage/apply';

jest.mock('@/storage/local/dbWrite', () => ({
  runDbWrite: async <T>(task: () => Promise<T>) => task(),
  withDbTransaction: async (_db: unknown, task: () => Promise<void>) => {
    await task();
  },
}));

jest.mock('@/storage/local/paintInvalidation', () => ({
  invalidatePaintsForAccounts: jest.fn(),
}));

jest.mock('@/storage/local/ids', () => ({
  nowIso: () => '2026-09-14T00:00:00.000Z',
}));

const paintMock = invalidatePaintsForAccounts as jest.Mock;

type Row = Record<string, unknown>;

/** Mirror of the storage WHERE — keep in lockstep with the SQL under test. */
function matches(tx: Row, userId: string, accountId: string): boolean {
  if (tx.user_id !== userId) return false;
  if (tx.cashback_rate_set !== 1) return false;
  if (tx.type === 'expense') return tx.outflow_account_id === accountId;
  if (tx.type === 'income') return tx.inflow_account_id === accountId;
  return false;
}

function createMemoryDb() {
  const accounts: Row[] = [
    {
      id: 'card-1',
      user_id: 'user-1',
      reward_point_value_paise: 100,
      updated_at: 't',
    },
  ];
  const transactions: Row[] = [
    {
      id: 'tx-exp-5',
      user_id: 'user-1',
      type: 'expense',
      outflow_account_id: 'card-1',
      inflow_account_id: null,
      cashback_rate_set: 1,
      cashback_percent_bp: 500,
      reward_point_value_paise: 100,
      updated_at: 't',
    },
    {
      id: 'tx-exp-0',
      user_id: 'user-1',
      type: 'expense',
      outflow_account_id: 'card-1',
      inflow_account_id: null,
      cashback_rate_set: 1,
      cashback_percent_bp: 0,
      reward_point_value_paise: 100,
      updated_at: 't',
    },
    {
      id: 'tx-exp-blank',
      user_id: 'user-1',
      type: 'expense',
      outflow_account_id: 'card-1',
      inflow_account_id: null,
      cashback_rate_set: 0,
      cashback_percent_bp: 0,
      reward_point_value_paise: 100,
      updated_at: 't',
    },
    {
      id: 'tx-inc-5',
      user_id: 'user-1',
      type: 'income',
      outflow_account_id: null,
      inflow_account_id: 'card-1',
      cashback_rate_set: 1,
      cashback_percent_bp: 500,
      reward_point_value_paise: 100,
      updated_at: 't',
    },
    {
      id: 'tx-inc-out-leg',
      user_id: 'user-1',
      type: 'income',
      outflow_account_id: 'card-1',
      inflow_account_id: 'savings-1',
      cashback_rate_set: 1,
      cashback_percent_bp: 500,
      reward_point_value_paise: 100,
      updated_at: 't',
    },
    {
      id: 'tx-trf',
      user_id: 'user-1',
      type: 'transfer',
      outflow_account_id: 'card-1',
      inflow_account_id: 'savings-1',
      cashback_rate_set: 0,
      cashback_percent_bp: 0,
      reward_point_value_paise: 100,
      updated_at: 't',
    },
    {
      id: 'tx-other',
      user_id: 'user-1',
      type: 'expense',
      outflow_account_id: 'card-2',
      inflow_account_id: null,
      cashback_rate_set: 1,
      cashback_percent_bp: 500,
      reward_point_value_paise: 100,
      updated_at: 't',
    },
  ];
  const recurringTemplates: Row[] = [
    {
      id: 'tmpl-1',
      user_id: 'user-1',
      cashback_rate_set: 1,
      cashback_percent_bp: 500,
    },
  ];
  const runSql: string[] = [];

  const db = {
    async getFirstAsync<T>(sql: string, ...params: unknown[]): Promise<T | null> {
      runSql.push(sql);
      if (sql.includes('COUNT(*)') && sql.includes('FROM transactions')) {
        const [userId, accountId] = params as [string, string];
        return {
          c: transactions.filter((tx) => matches(tx, userId, accountId)).length,
        } as T;
      }
      return null;
    },
    async runAsync(sql: string, ...params: unknown[]) {
      runSql.push(sql);
      if (sql.startsWith('UPDATE accounts')) {
        const [paise, updatedAt, accountId, userId] = params as [
          number,
          string,
          string,
          string,
        ];
        const row = accounts.find(
          (a) => a.id === accountId && a.user_id === userId,
        );
        if (!row) return { changes: 0, lastInsertRowId: 0 };
        row.reward_point_value_paise = paise;
        row.updated_at = updatedAt;
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('UPDATE transactions')) {
        const [paise, updatedAt, userId, accountId] = params as [
          number,
          string,
          string,
          string,
        ];
        let changes = 0;
        for (const tx of transactions) {
          if (matches(tx, userId, accountId)) {
            tx.reward_point_value_paise = paise;
            tx.updated_at = updatedAt;
            changes += 1;
          }
        }
        return { changes, lastInsertRowId: 0 };
      }
      return { changes: 0, lastInsertRowId: 0 };
    },
  };

  return {
    db: db as unknown as AppDatabase,
    accounts,
    transactions,
    recurringTemplates,
    runSql,
  };
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('countCashbackTxnsForAccount', () => {
  it('counts only cashback-rate rows on the primary account', async () => {
    const { db } = createMemoryDb();
    await expect(
      countCashbackTxnsForAccount(db, 'user-1', 'card-1'),
    ).resolves.toBe(3);
  });

  it('uses the outflow / inflow predicate, never account_id', async () => {
    const { db, runSql } = createMemoryDb();
    await countCashbackTxnsForAccount(db, 'user-1', 'card-1');

    const sql = runSql[0]!;
    expect(sql).toContain('cashback_rate_set = 1');
    expect(sql).toContain('outflow_account_id');
    expect(sql).toContain('inflow_account_id');
    expect(sql).not.toMatch(/(?<![a-z_])account_id/);
  });
});

describe('applyRewardPointValueToExisting', () => {
  it('saves the account value and restamps matching rows, keeping each %', async () => {
    const { db, accounts, transactions, recurringTemplates, runSql } =
      createMemoryDb();
    const templatesBefore = JSON.parse(
      JSON.stringify(recurringTemplates),
    ) as Row[];

    await expect(
      applyRewardPointValueToExisting(db, 'user-1', 'card-1', 50),
    ).resolves.toBe(50);

    expect(accounts[0]!.reward_point_value_paise).toBe(50);
    expect(accounts[0]!.updated_at).toBe('2026-09-14T00:00:00.000Z');

    for (const id of ['tx-exp-5', 'tx-exp-0', 'tx-inc-5']) {
      const tx = transactions.find((t) => t.id === id)!;
      expect(tx.reward_point_value_paise).toBe(50);
      expect(tx.updated_at).toBe('2026-09-14T00:00:00.000Z');
    }
    // Each row keeps its own cashback % — 5% stays 5%, 0% stays 0%.
    expect(
      transactions.find((t) => t.id === 'tx-exp-5')!.cashback_percent_bp,
    ).toBe(500);
    expect(
      transactions.find((t) => t.id === 'tx-exp-0')!.cashback_percent_bp,
    ).toBe(0);

    // Blank %, transfers, other accounts, and the non-primary income leg stay.
    for (const id of ['tx-exp-blank', 'tx-trf', 'tx-other', 'tx-inc-out-leg']) {
      expect(
        transactions.find((t) => t.id === id)!.reward_point_value_paise,
      ).toBe(100);
    }

    // Templates are never written or changed.
    expect(recurringTemplates).toEqual(templatesBefore);
    expect(runSql.some((s) => s.includes('recurring_templates'))).toBe(false);
  });

  it('UPDATE shares the count WHERE (outflow / inflow, no account_id)', async () => {
    const { db, runSql } = createMemoryDb();
    await applyRewardPointValueToExisting(db, 'user-1', 'card-1', 25);

    const sql = runSql.find((s) => s.startsWith('UPDATE transactions'))!;
    expect(sql).toContain('SET reward_point_value_paise = ?');
    expect(sql).toContain('cashback_rate_set = 1');
    expect(sql).toContain('outflow_account_id');
    expect(sql).toContain('inflow_account_id');
    expect(sql).not.toMatch(/(?<![a-z_])account_id/);
  });

  it('invalidates paints once for the account', async () => {
    const { db } = createMemoryDb();
    await applyRewardPointValueToExisting(db, 'user-1', 'card-1', 50);

    expect(paintMock).toHaveBeenCalledTimes(1);
    expect(paintMock).toHaveBeenCalledWith('user-1', ['card-1'], 'accounts');
  });

  it('rejects an out-of-range value before any write', async () => {
    const { db, runSql } = createMemoryDb();
    await expect(
      applyRewardPointValueToExisting(db, 'user-1', 'card-1', 0),
    ).rejects.toThrow(/between 0\.01 and 1,000\.00/);

    expect(runSql).toHaveLength(0);
    expect(paintMock).not.toHaveBeenCalled();
  });

  it('throws when the account row was not updated', async () => {
    const { db, runSql } = createMemoryDb();
    await expect(
      applyRewardPointValueToExisting(db, 'user-1', 'missing', 50),
    ).rejects.toThrow(/Account was not updated/);

    expect(runSql.some((s) => s.startsWith('UPDATE transactions'))).toBe(
      false,
    );
    expect(paintMock).not.toHaveBeenCalled();
  });
});
