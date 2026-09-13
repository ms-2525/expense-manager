/**
 * Payee scope conversion carries SMS aliases (features/smsPayeeAliases).
 * Global → Account-wise clones alias rows per account; Account-wise →
 * Global unions them onto the merge survivor. In-memory SQL stand-in.
 */

import type { AppDatabase } from '../dbWrite';
import { convertMasterScope } from '../masterScopeConversion';
import { clearAllPaints } from '../paintInvalidation';

jest.mock('../dbWrite', () => ({
  runDbWrite: async <T>(task: () => Promise<T>) => task(),
  withDbTransaction: async (_db: unknown, task: () => Promise<void>) => {
    await task();
  },
}));

jest.mock('../paintInvalidation', () => ({
  clearAllPaints: jest.fn(),
}));

let mockIdSeq = 0;
jest.mock('../ids', () => ({
  newId: () => {
    mockIdSeq += 1;
    return `id-${mockIdSeq}`;
  },
  nowIso: () => '2026-09-13T00:00:00.000Z',
}));

type PayeeRow = {
  id: string;
  user_id: string;
  name: string;
  account_id: string | null;
  icon: string | null;
  sort_order: number;
};

type AliasRow = {
  id: string;
  user_id: string;
  payee_id: string;
  alias: string;
  sort_order: number;
};

type TxnRow = {
  id: string;
  user_id: string;
  type: string;
  outflow_account_id: string | null;
  inflow_account_id: string | null;
  payee_id: string | null;
};

function accountRow(id: string, sortOrder: number) {
  return {
    id,
    user_id: 'u1',
    name: id,
    type: 'Bank',
    is_credit_card: 0,
    opening_balance_minor: 0,
    opening_as_of_date: '2026-01-01',
    credit_limit_minor: null,
    billing_cycle_day: null,
    payment_due_day: null,
    color_hex: null,
    icon: null,
    sort_order: sortOrder,
    is_archived: 0,
    created_at: 't0',
    updated_at: 't0',
  };
}

function createPayeeDb(seed: { payees: PayeeRow[]; aliases: AliasRow[] }) {
  const payees = seed.payees.map((row) => ({ ...row }));
  const aliases = seed.aliases.map((row) => ({ ...row }));
  const accounts = [accountRow('acc-a', 0), accountRow('acc-b', 1)];
  const transactions: TxnRow[] = [
    {
      id: 'tx-a',
      user_id: 'u1',
      type: 'expense',
      outflow_account_id: 'acc-a',
      inflow_account_id: null,
      payee_id: null,
    },
    {
      id: 'tx-b',
      user_id: 'u1',
      type: 'expense',
      outflow_account_id: 'acc-b',
      inflow_account_id: null,
      payee_id: null,
    },
  ];
  let scope: 'global' | 'account_wise' = 'global';

  const db = {
    async getAllAsync<T>(sql: string, ...params: unknown[]): Promise<T[]> {
      if (sql.includes('FROM accounts')) {
        return accounts.filter((a) => a.user_id === params[0]) as T[];
      }
      if (sql.includes('FROM payees')) {
        const userId = params[0] as string;
        let rows = payees.filter((p) => p.user_id === userId);
        // Match WHERE filters only — the merge ORDER BY also mentions
        // account_id IS NULL (nulls-first), which must not filter.
        const where = (sql.split(/ORDER\s+BY/i)[0] ?? '');
        if (/account_id\s+IS\s+NULL/i.test(where)) {
          rows = rows.filter((p) => p.account_id == null);
        }
        return rows
          .slice()
          .sort(
            (a, b) =>
              (a.account_id ?? '').localeCompare(b.account_id ?? '') ||
              a.sort_order - b.sort_order,
          ) as T[];
      }
      if (sql.includes('FROM payee_aliases')) {
        const [userId, payeeId] = params as [string, string];
        return aliases
          .filter((a) => a.user_id === userId && a.payee_id === payeeId)
          .sort((a, b) => a.sort_order - b.sort_order) as T[];
      }
      if (sql.includes('FROM transactions')) {
        const userId = params[0] as string;
        return transactions
          .filter((t) => t.user_id === userId)
          .map((t) => ({
            ...t,
            fk: t.payee_id,
            owner:
              t.type === 'income'
                ? t.inflow_account_id
                : t.outflow_account_id,
          })) as T[];
      }
      if (sql.includes('FROM recurring_templates')) {
        return [] as T[];
      }
      throw new Error(`Unhandled getAllAsync SQL in mock: ${sql}`);
    },
    async getFirstAsync<T>(
      sql: string,
      ...params: unknown[]
    ): Promise<T | null> {
      if (sql.includes('FROM master_scope_settings')) {
        const [userId, masterType] = params as [string, string];
        if (userId === 'u1' && masterType === 'payee') {
          return { scope } as T;
        }
        return null;
      }
      return null;
    },
    async runAsync(sql: string, ...params: unknown[]) {
      if (sql.startsWith('INSERT INTO payees')) {
        const [id, userId, name, accountId, icon, sortOrder] = params as [
          string,
          string,
          string,
          string | null,
          string | null,
          number,
        ];
        payees.push({
          id,
          user_id: userId,
          name,
          account_id: accountId,
          icon,
          sort_order: sortOrder,
        });
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('INSERT INTO payee_aliases')) {
        const [id, userId, payeeId, alias, sortOrder] = params as [
          string,
          string,
          string,
          string,
          number,
        ];
        aliases.push({
          id,
          user_id: userId,
          payee_id: payeeId,
          alias,
          sort_order: sortOrder,
        });
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('UPDATE transactions SET payee_id')) {
        // Clone path updates by row id; merge path updates by old FK.
        if (sql.includes('AND payee_id = ?')) {
          const [survivorId, , userId, oldId] = params as [
            string,
            string,
            string,
            string,
          ];
          for (const row of transactions) {
            if (row.user_id === userId && row.payee_id === oldId) {
              row.payee_id = survivorId;
            }
          }
        } else {
          const [cloneId, , userId, txId] = params as [
            string,
            string,
            string,
            string,
          ];
          const row = transactions.find(
            (t) => t.user_id === userId && t.id === txId,
          );
          if (row) row.payee_id = cloneId;
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('UPDATE recurring_templates')) {
        return { changes: 0, lastInsertRowId: 0 };
      }
      if (sql.startsWith('DELETE FROM payee_aliases')) {
        const [userId, payeeId] = params as [string, string];
        for (let i = aliases.length - 1; i >= 0; i -= 1) {
          if (
            aliases[i]!.user_id === userId &&
            aliases[i]!.payee_id === payeeId
          ) {
            aliases.splice(i, 1);
          }
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('DELETE FROM payees')) {
        // Emulate ON DELETE CASCADE like the app connection (FK ON).
        const cascade = (ids: Set<string>) => {
          for (let i = aliases.length - 1; i >= 0; i -= 1) {
            if (aliases[i]!.user_id === params[0] && ids.has(aliases[i]!.payee_id)) {
              aliases.splice(i, 1);
            }
          }
        };
        // By id (merge) or by partition (clone globals / merge leftovers).
        if (sql.includes('AND id = ?')) {
          const [userId, id] = params as [string, string];
          const idx = payees.findIndex(
            (p) => p.user_id === userId && p.id === id,
          );
          if (idx >= 0) {
            cascade(new Set([payees[idx]!.id]));
            payees.splice(idx, 1);
          }
        } else if (/account_id\s+IS\s+NOT\s+NULL/i.test(sql)) {
          const [userId] = params as [string];
          const ids = new Set(
            payees
              .filter((p) => p.user_id === userId && p.account_id != null)
              .map((p) => p.id),
          );
          cascade(ids);
          for (let i = payees.length - 1; i >= 0; i -= 1) {
            if (payees[i]!.user_id === userId && payees[i]!.account_id != null) {
              payees.splice(i, 1);
            }
          }
        } else {
          const [userId] = params as [string];
          const ids = new Set(
            payees
              .filter((p) => p.user_id === userId && p.account_id == null)
              .map((p) => p.id),
          );
          cascade(ids);
          for (let i = payees.length - 1; i >= 0; i -= 1) {
            if (payees[i]!.user_id === userId && payees[i]!.account_id == null) {
              payees.splice(i, 1);
            }
          }
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('UPDATE payees')) {
        const [sortOrder, , userId, id] = params as [
          number,
          string,
          string,
          string,
        ];
        const row = payees.find((p) => p.user_id === userId && p.id === id);
        if (row) {
          row.account_id = null;
          row.sort_order = sortOrder;
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('UPDATE master_scope_settings')) {
        const [next] = params as ['global' | 'account_wise'];
        scope = next;
        return { changes: 1, lastInsertRowId: 0 };
      }
      throw new Error(`Unhandled runAsync SQL in mock: ${sql}`);
    },
  };

  return {
    db: db as unknown as AppDatabase,
    payees,
    aliases,
    transactions,
  };
}

describe('payee scope conversion carries aliases', () => {
  beforeEach(() => {
    mockIdSeq = 0;
    jest.mocked(clearAllPaints).mockClear();
  });

  it('Global → Account-wise copies alias text and order onto every clone', async () => {
    const store = createPayeeDb({
      payees: [
        {
          id: 'amz',
          user_id: 'u1',
          name: 'Amazon',
          account_id: null,
          icon: null,
          sort_order: 0,
        },
      ],
      aliases: [
        { id: 'a1', user_id: 'u1', payee_id: 'amz', alias: 'APL', sort_order: 0 },
        {
          id: 'a2',
          user_id: 'u1',
          payee_id: 'amz',
          alias: 'AMAZON PAY',
          sort_order: 1,
        },
      ],
    });
    store.transactions[0]!.payee_id = 'amz';
    store.transactions[1]!.payee_id = 'amz';

    await convertMasterScope(store.db, 'u1', 'payee', 'account_wise');

    const clones = store.payees.filter((p) => p.account_id !== null);
    expect(clones).toHaveLength(2);
    for (const clone of clones) {
      const rows = store.aliases
        .filter((a) => a.payee_id === clone.id)
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((a) => a.alias);
      expect(rows).toEqual(['APL', 'AMAZON PAY']);
    }
    // Globals (and their alias rows) are gone; txs re-pointed per account.
    expect(store.payees.some((p) => p.id === 'amz')).toBe(false);
    expect(store.aliases.some((a) => a.payee_id === 'amz')).toBe(false);
    const cloneA = clones.find((p) => p.account_id === 'acc-a')!;
    const cloneB = clones.find((p) => p.account_id === 'acc-b')!;
    expect(store.transactions[0]!.payee_id).toBe(cloneA.id);
    expect(store.transactions[1]!.payee_id).toBe(cloneB.id);
    expect(clearAllPaints).toHaveBeenCalled();
  });

  it('Account-wise → Global unions aliases onto the survivor, skipping dupes', async () => {
    const store = createPayeeDb({
      payees: [
        {
          id: 'cafe-a',
          user_id: 'u1',
          name: 'Cafe',
          account_id: 'acc-a',
          icon: null,
          sort_order: 0,
        },
        {
          id: 'cafe-b',
          user_id: 'u1',
          name: 'Cafe',
          account_id: 'acc-b',
          icon: null,
          sort_order: 0,
        },
      ],
      aliases: [
        {
          id: 'a1',
          user_id: 'u1',
          payee_id: 'cafe-a',
          alias: 'APL',
          sort_order: 0,
        },
        {
          id: 'a2',
          user_id: 'u1',
          payee_id: 'cafe-b',
          alias: 'apl',
          sort_order: 0,
        },
        {
          id: 'a3',
          user_id: 'u1',
          payee_id: 'cafe-b',
          alias: 'CC',
          sort_order: 1,
        },
      ],
    });
    // Flip the scope flag so convert runs the merge path.
    await store.db.runAsync(
      `UPDATE master_scope_settings SET scope = ?, updated_at = ? WHERE user_id = ? AND master_type = ?`,
      'account_wise',
      't1',
      'u1',
      'payee',
    );

    await convertMasterScope(store.db, 'u1', 'payee', 'global');

    const globals = store.payees.filter((p) => p.account_id == null);
    expect(globals).toHaveLength(1);
    expect(globals[0]!.id).toBe('cafe-a');
    const rows = store.aliases
      .filter((a) => a.payee_id === 'cafe-a')
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((a) => a.alias);
    // Survivor order kept; 'apl' skipped as a dupe of APL; CC appended.
    expect(rows).toEqual(['APL', 'CC']);
    expect(store.aliases.some((a) => a.payee_id === 'cafe-b')).toBe(false);
  });
});
