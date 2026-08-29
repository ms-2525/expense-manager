/**
 * Master scope conversion Global ↔ Account-wise (ticket 06).
 * Lightweight in-memory SQLite stand-in covering conversion SQL paths.
 */

import { convertMasterScope } from '../masterScopeConversion';
import { getMasterScope } from '../masterScope';
import { clearAllPaints } from '../paintInvalidation';
import type { AppDatabase } from '../dbWrite';

jest.mock('../paintInvalidation', () => ({
  clearAllPaints: jest.fn(),
}));

jest.mock('expo-crypto', () => {
  let n = 0;
  return {
    randomUUID: jest.fn(() => {
      n += 1;
      return `uuid-${n}`;
    }),
  };
});

type ScopeRow = {
  id: string;
  user_id: string;
  master_type: string;
  scope: string;
  updated_at: string;
};

type ModeRow = {
  id: string;
  user_id: string;
  name: string;
  account_id: string | null;
  icon: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

type AccountRow = {
  id: string;
  user_id: string;
  name: string;
  type: string | null;
  opening_balance_minor: number;
  opening_as_of_date: string;
  credit_limit_minor: number | null;
  billing_cycle_day: number | null;
  payment_due_day: number | null;
  color_hex: string | null;
  icon: string | null;
  sort_order: number | null;
  is_archived: number;
  created_at: string;
  updated_at: string;
};

type TxnRow = {
  id: string;
  user_id: string;
  type: string;
  outflow_account_id: string | null;
  inflow_account_id: string | null;
  payment_mode_id: string | null;
  updated_at: string;
};

type CashbackRow = {
  id: string;
  user_id: string;
  percent_bp: number;
  account_id: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

function createConversionDb() {
  const scopes: ScopeRow[] = [
    {
      id: 's-mode',
      user_id: 'u1',
      master_type: 'payment_mode',
      scope: 'global',
      updated_at: 't0',
    },
    {
      id: 's-cb',
      user_id: 'u1',
      master_type: 'cashback_rate',
      scope: 'global',
      updated_at: 't0',
    },
    {
      id: 's-tag',
      user_id: 'u1',
      master_type: 'tag',
      scope: 'global',
      updated_at: 't0',
    },
    {
      id: 's-payee',
      user_id: 'u1',
      master_type: 'payee',
      scope: 'global',
      updated_at: 't0',
    },
    {
      id: 's-cat',
      user_id: 'u1',
      master_type: 'category',
      scope: 'global',
      updated_at: 't0',
    },
    {
      id: 's-sub',
      user_id: 'u1',
      master_type: 'subcategory',
      scope: 'global',
      updated_at: 't0',
    },
  ];
  const accounts: AccountRow[] = [
    {
      id: 'acc-a',
      user_id: 'u1',
      name: 'Bank A',
      type: 'Bank',
      opening_balance_minor: 0,
      opening_as_of_date: '2026-01-01',
      credit_limit_minor: null,
      billing_cycle_day: null,
      payment_due_day: null,
      color_hex: null,
      icon: null,
      sort_order: 0,
      is_archived: 0,
      created_at: 't0',
      updated_at: 't0',
    },
    {
      id: 'acc-b',
      user_id: 'u1',
      name: 'Bank B',
      type: 'Bank',
      opening_balance_minor: 0,
      opening_as_of_date: '2026-01-01',
      credit_limit_minor: null,
      billing_cycle_day: null,
      payment_due_day: null,
      color_hex: null,
      icon: null,
      sort_order: 1,
      is_archived: 0,
      created_at: 't0',
      updated_at: 't0',
    },
  ];
  const modes: ModeRow[] = [
    {
      id: 'mode-upi',
      user_id: 'u1',
      name: 'UPI',
      account_id: null,
      icon: null,
      sort_order: 0,
      created_at: 't0',
      updated_at: 't0',
    },
  ];
  const cashbacks: CashbackRow[] = [
    {
      id: 'cb-1',
      user_id: 'u1',
      percent_bp: 100,
      account_id: null,
      sort_order: 0,
      created_at: 't0',
      updated_at: 't0',
    },
  ];
  const transactions: TxnRow[] = [
    {
      id: 'tx1',
      user_id: 'u1',
      type: 'expense',
      outflow_account_id: 'acc-a',
      inflow_account_id: null,
      payment_mode_id: 'mode-upi',
      updated_at: 't0',
    },
    {
      id: 'tx2',
      user_id: 'u1',
      type: 'expense',
      outflow_account_id: 'acc-b',
      inflow_account_id: null,
      payment_mode_id: 'mode-upi',
      updated_at: 't0',
    },
  ];
  let inTransaction = false;

  const db = {
    isInTransactionSync() {
      return inTransaction;
    },
    async execAsync(sql: string) {
      const n = sql.trim().toUpperCase();
      if (n.startsWith('BEGIN')) inTransaction = true;
      if (n === 'COMMIT' || n === 'ROLLBACK') inTransaction = false;
    },
    async getAllAsync<T>(sql: string, ...params: unknown[]): Promise<T[]> {
      if (sql.includes('FROM master_scope_settings')) {
        const userId = params[0] as string;
        return scopes.filter((s) => s.user_id === userId) as T[];
      }
      if (sql.includes('FROM accounts a') || sql.includes('FROM accounts')) {
        const userId = params[0] as string;
        return accounts
          .filter((a) => a.user_id === userId && a.is_archived === 0)
          .map((a) => ({ ...a, is_credit_card: 0 })) as T[];
      }
      if (sql.includes('FROM payment_modes')) {
        const userId = params[0] as string;
        // Match WHERE filters only — not ORDER BY "CASE WHEN account_id IS NULL".
        if (/AND\s+account_id\s+IS\s+NULL/i.test(sql)) {
          return modes.filter(
            (m) => m.user_id === userId && m.account_id === null,
          ) as T[];
        }
        if (/AND\s+account_id\s+IS\s+NOT\s+NULL/i.test(sql)) {
          return modes.filter(
            (m) => m.user_id === userId && m.account_id !== null,
          ) as T[];
        }
        // Bare WHERE user_id only (merge includes leftover globals).
        if (/WHERE\s+user_id\s*=\s*\?/i.test(sql) && !/account_id/i.test(sql.split('WHERE')[1]?.split('ORDER')[0] ?? '')) {
          return modes.filter((m) => m.user_id === userId) as T[];
        }
        return modes.filter((m) => m.user_id === userId) as T[];
      }
      if (sql.includes('FROM cashback_rates')) {
        const userId = params[0] as string;
        // Match WHERE filters only — not ORDER BY "CASE WHEN account_id IS NULL".
        if (/AND\s+account_id\s+IS\s+NULL/i.test(sql)) {
          return cashbacks.filter(
            (c) => c.user_id === userId && c.account_id === null,
          ) as T[];
        }
        if (/AND\s+account_id\s+IS\s+NOT\s+NULL/i.test(sql)) {
          return cashbacks.filter(
            (c) => c.user_id === userId && c.account_id !== null,
          ) as T[];
        }
        return cashbacks.filter((c) => c.user_id === userId) as T[];
      }
      if (sql.includes('FROM transactions')) {
        const userId = params[0] as string;
        return transactions
          .filter((t) => t.user_id === userId)
          .map((t) => ({
            ...t,
            fk: t.payment_mode_id,
            owner:
              t.type === 'income' ? t.inflow_account_id : t.outflow_account_id,
          })) as T[];
      }
      if (sql.includes('FROM recurring_templates')) {
        return [] as T[];
      }
      if (sql.includes('COUNT(*)')) {
        const userId = params[0] as string;
        if (sql.includes('payment_modes')) {
          const c = modes.filter(
            (m) =>
              m.user_id === userId &&
              (sql.includes('IS NULL')
                ? m.account_id === null
                : m.account_id !== null),
          ).length;
          return [{ c }] as T[];
        }
        if (sql.includes('cashback_rates')) {
          const c = cashbacks.filter(
            (m) =>
              m.user_id === userId &&
              (sql.includes('IS NULL')
                ? m.account_id === null
                : m.account_id !== null),
          ).length;
          return [{ c }] as T[];
        }
      }
      return [] as T[];
    },
    async getFirstAsync<T>(sql: string, ...params: unknown[]): Promise<T | null> {
      if (sql.includes('FROM master_scope_settings')) {
        const [userId, masterType] = params as [string, string];
        const row = scopes.find(
          (s) => s.user_id === userId && s.master_type === masterType,
        );
        return (row as T) ?? null;
      }
      if (sql.includes('COUNT(*)')) {
        const rows = await db.getAllAsync<{ c: number }>(sql, ...params);
        return (rows[0] as T) ?? ({ c: 0 } as T);
      }
      return null;
    },
    async runAsync(sql: string, ...params: unknown[]) {
      if (sql.startsWith('UPDATE master_scope_settings')) {
        const [scope, updatedAt, userId, masterType] = params as [
          string,
          string,
          string,
          string,
        ];
        const row = scopes.find(
          (s) => s.user_id === userId && s.master_type === masterType,
        );
        if (row) {
          row.scope = scope;
          row.updated_at = updatedAt;
          return { changes: 1, lastInsertRowId: 0 };
        }
        return { changes: 0, lastInsertRowId: 0 };
      }
      if (sql.startsWith('INSERT INTO payment_modes')) {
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
        modes.push({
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
        cashbacks.push({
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
      if (sql.includes('UPDATE transactions SET payment_mode_id')) {
        const [modeId, , userId, txId] = params as [
          string,
          string,
          string,
          string,
        ];
        const tx = transactions.find(
          (t) => t.id === txId && t.user_id === userId,
        );
        if (tx) tx.payment_mode_id = modeId;
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.includes('UPDATE payment_modes')) {
        // promote to global
        const [sortOrder, updatedAt, userId, id] = params as [
          number,
          string,
          string,
          string,
        ];
        const m = modes.find((x) => x.id === id && x.user_id === userId);
        if (m) {
          m.account_id = null;
          m.sort_order = sortOrder;
          m.updated_at = updatedAt;
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.includes('UPDATE cashback_rates')) {
        const [sortOrder, updatedAt, userId, id] = params as [
          number,
          string,
          string,
          string,
        ];
        const c = cashbacks.find((x) => x.id === id && x.user_id === userId);
        if (c) {
          // Mirror idx_cashback_rates_user_bp_global
          const conflict = cashbacks.find(
            (x) =>
              x.user_id === userId &&
              x.id !== id &&
              x.account_id === null &&
              x.percent_bp === c.percent_bp,
          );
          if (conflict) {
            throw new Error(
              'UNIQUE constraint failed: cashback_rates.user_id, cashback_rates.percent_bp',
            );
          }
          c.account_id = null;
          c.sort_order = sortOrder;
          c.updated_at = updatedAt;
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('DELETE FROM payment_modes')) {
        if (sql.includes('account_id IS NULL')) {
          const userId = params[0] as string;
          for (let i = modes.length - 1; i >= 0; i--) {
            if (modes[i].user_id === userId && modes[i].account_id === null) {
              modes.splice(i, 1);
            }
          }
        } else if (sql.includes('account_id IS NOT NULL')) {
          const userId = params[0] as string;
          for (let i = modes.length - 1; i >= 0; i--) {
            if (modes[i].user_id === userId && modes[i].account_id !== null) {
              modes.splice(i, 1);
            }
          }
        } else {
          const [userId, id] = params as [string, string];
          const idx = modes.findIndex(
            (m) => m.user_id === userId && m.id === id,
          );
          if (idx >= 0) modes.splice(idx, 1);
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('DELETE FROM cashback_rates')) {
        if (sql.includes('account_id IS NULL')) {
          const userId = params[0] as string;
          for (let i = cashbacks.length - 1; i >= 0; i--) {
            if (
              cashbacks[i].user_id === userId &&
              cashbacks[i].account_id === null
            ) {
              cashbacks.splice(i, 1);
            }
          }
        } else if (sql.includes('account_id IS NOT NULL')) {
          const userId = params[0] as string;
          for (let i = cashbacks.length - 1; i >= 0; i--) {
            if (
              cashbacks[i].user_id === userId &&
              cashbacks[i].account_id !== null
            ) {
              cashbacks.splice(i, 1);
            }
          }
        } else {
          const [userId, id] = params as [string, string];
          const idx = cashbacks.findIndex(
            (m) => m.user_id === userId && m.id === id,
          );
          if (idx >= 0) cashbacks.splice(idx, 1);
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      return { changes: 0, lastInsertRowId: 0 };
    },
  };

  return {
    db: db as unknown as AppDatabase,
    modes,
    cashbacks,
    transactions,
    scopes,
  };
}

describe('master scope conversion', () => {
  it('Global → Account-wise clones payment modes per account and re-points txs', async () => {
    const { db, modes, transactions } = createConversionDb();
    await convertMasterScope(db, 'u1', 'payment_mode', 'account_wise');

    expect(await getMasterScope(db, 'u1', 'payment_mode')).toBe('account_wise');
    const globals = modes.filter((m) => m.account_id === null);
    expect(globals).toHaveLength(0);
    const forA = modes.filter((m) => m.account_id === 'acc-a');
    const forB = modes.filter((m) => m.account_id === 'acc-b');
    expect(forA).toHaveLength(1);
    expect(forB).toHaveLength(1);
    expect(forA[0].name).toBe('UPI');
    expect(forB[0].name).toBe('UPI');
    expect(forA[0].id).not.toBe(forB[0].id);

    expect(transactions.find((t) => t.id === 'tx1')?.payment_mode_id).toBe(
      forA[0].id,
    );
    expect(transactions.find((t) => t.id === 'tx2')?.payment_mode_id).toBe(
      forB[0].id,
    );
  });

  it('Account-wise → Global merges modes by name', async () => {
    const { db, modes } = createConversionDb();
    await convertMasterScope(db, 'u1', 'payment_mode', 'account_wise');
    await convertMasterScope(db, 'u1', 'payment_mode', 'global');

    expect(await getMasterScope(db, 'u1', 'payment_mode')).toBe('global');
    const globals = modes.filter((m) => m.account_id === null);
    expect(globals).toHaveLength(1);
    expect(globals[0].name).toBe('UPI');
    expect(modes.filter((m) => m.account_id !== null)).toHaveLength(0);
  });

  it('cashback G→I clones rates without needing tx FK rewrite', async () => {
    const { db, cashbacks } = createConversionDb();
    await convertMasterScope(db, 'u1', 'cashback_rate', 'account_wise');
    expect(await getMasterScope(db, 'u1', 'cashback_rate')).toBe('account_wise');
    expect(cashbacks.filter((c) => c.account_id === null)).toHaveLength(0);
    expect(cashbacks.filter((c) => c.account_id === 'acc-a')).toHaveLength(1);
    expect(cashbacks.filter((c) => c.account_id === 'acc-b')).toHaveLength(1);
    expect(
      cashbacks.find((c) => c.account_id === 'acc-a')?.percent_bp,
    ).toBe(100);
  });

  it('cashback Account-wise → Global merges duplicate percent_bp across accounts', async () => {
    const { db, cashbacks } = createConversionDb();
    await convertMasterScope(db, 'u1', 'cashback_rate', 'account_wise');
    // Each account has 100bp; merge must yield one global row, not unique-fail.
    await convertMasterScope(db, 'u1', 'cashback_rate', 'global');

    expect(await getMasterScope(db, 'u1', 'cashback_rate')).toBe('global');
    const globals = cashbacks.filter((c) => c.account_id === null);
    expect(globals).toHaveLength(1);
    expect(globals[0].percent_bp).toBe(100);
    expect(cashbacks.filter((c) => c.account_id !== null)).toHaveLength(0);
  });

  it('cashback AW→G tolerates leftover global with same percent_bp', async () => {
    const { db, cashbacks } = createConversionDb();
    // Simulate mixed state: global 100bp still present + per-account 100bp.
    cashbacks.push(
      {
        id: 'cb-a',
        user_id: 'u1',
        percent_bp: 100,
        account_id: 'acc-a',
        sort_order: 0,
        created_at: 't0',
        updated_at: 't0',
      },
      {
        id: 'cb-b',
        user_id: 'u1',
        percent_bp: 100,
        account_id: 'acc-b',
        sort_order: 0,
        created_at: 't0',
        updated_at: 't0',
      },
      {
        id: 'cb-a-2',
        user_id: 'u1',
        percent_bp: 200,
        account_id: 'acc-a',
        sort_order: 1,
        created_at: 't0',
        updated_at: 't0',
      },
    );
    // Mark scope account-wise so convert runs merge path.
    const scope = (await db.getFirstAsync(
      'SELECT * FROM master_scope_settings WHERE user_id = ? AND master_type = ?',
      'u1',
      'cashback_rate',
    )) as { scope: string } | null;
    expect(scope).toBeTruthy();
    await db.runAsync(
      `UPDATE master_scope_settings SET scope = ?, updated_at = ? WHERE user_id = ? AND master_type = ?`,
      'account_wise',
      't1',
      'u1',
      'cashback_rate',
    );

    await convertMasterScope(db, 'u1', 'cashback_rate', 'global');

    expect(await getMasterScope(db, 'u1', 'cashback_rate')).toBe('global');
    const globals = cashbacks
      .filter((c) => c.account_id === null)
      .map((c) => c.percent_bp)
      .sort((a, b) => a - b);
    expect(globals).toEqual([100, 200]);
    expect(cashbacks.filter((c) => c.account_id !== null)).toHaveLength(0);
  });

  it('no-op when already at target scope', async () => {
    const { db, modes } = createConversionDb();
    const before = modes.length;
    await convertMasterScope(db, 'u1', 'payment_mode', 'global');
    expect(modes).toHaveLength(before);
  });

  it('category conversion sets both category and subcategory scopes', async () => {
    const { db } = createConversionDb();
    await convertMasterScope(db, 'u1', 'category', 'account_wise');
    expect(await getMasterScope(db, 'u1', 'category')).toBe('account_wise');
    expect(await getMasterScope(db, 'u1', 'subcategory')).toBe('account_wise');

    await convertMasterScope(db, 'u1', 'category', 'global');
    expect(await getMasterScope(db, 'u1', 'category')).toBe('global');
    expect(await getMasterScope(db, 'u1', 'subcategory')).toBe('global');
  });

  it('subcategory convert key also couples both scopes', async () => {
    const { db } = createConversionDb();
    await convertMasterScope(db, 'u1', 'subcategory', 'account_wise');
    expect(await getMasterScope(db, 'u1', 'category')).toBe('account_wise');
    expect(await getMasterScope(db, 'u1', 'subcategory')).toBe('account_wise');
  });

  it('clears paint caches after a successful conversion', async () => {
    const { db } = createConversionDb();
    jest.mocked(clearAllPaints).mockClear();
    await convertMasterScope(db, 'u1', 'payment_mode', 'account_wise');
    expect(clearAllPaints).toHaveBeenCalled();
  });
});

