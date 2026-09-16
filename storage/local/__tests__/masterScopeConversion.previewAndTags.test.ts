/**
 * Scope-conversion preview counts, tag clone/merge, income/recurring
 * payment_mode owners, empty-account flag flip, and category budget wipe.
 * In-memory SQL stand-in (no BEGIN/COMMIT).
 */

import type { AppDatabase } from '../dbWrite';
import {
  convertMasterScope,
  getScopeConversionPreview,
} from '../masterScopeConversion';
import { getMasterScope } from '../masterScope';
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

type Scope = 'global' | 'account_wise';

type AccountRow = {
  id: string;
  user_id: string;
  name: string;
  type: string | null;
  is_credit_card: number;
  opening_balance_minor: number;
  opening_as_of_date: string;
  credit_limit_minor: number | null;
  billing_cycle_day: number | null;
  payment_due_day: number | null;
  color_hex: string | null;
  icon: string | null;
  sort_order: number;
  is_archived: number;
  created_at: string;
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

type TagRow = {
  id: string;
  user_id: string;
  name: string;
  account_id: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

type CatRow = {
  id: string;
  user_id: string;
  name: string;
  kind: string;
  account_id: string | null;
  is_system: number;
  is_investment: number;
  icon: string | null;
  sort_order: number;
};

type SubRow = {
  id: string;
  user_id: string;
  category_id: string;
  name: string;
  account_id: string | null;
  icon: string | null;
  sort_order: number;
};

type TxnRow = {
  id: string;
  user_id: string;
  type: string;
  outflow_account_id: string | null;
  inflow_account_id: string | null;
  payment_mode_id: string | null;
  category_id: string | null;
  subcategory_id: string | null;
};

type RecRow = {
  id: string;
  user_id: string;
  type: string;
  outflow_account_id: string | null;
  inflow_account_id: string | null;
  payment_mode_id: string | null;
};

type LinkRow = {
  user_id: string;
  transaction_id: string;
  tag_id: string;
};

type RecLinkRow = {
  user_id: string;
  template_id: string;
  tag_id: string;
};

type BudgetRow = {
  id: string;
  user_id: string;
};

function accountRow(
  id: string,
  sortOrder: number,
  extras?: { is_archived?: number },
): AccountRow {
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
    is_archived: extras?.is_archived ?? 0,
    created_at: 't0',
    updated_at: 't0',
  };
}

function defaultUpi(): ModeRow {
  return {
    id: 'mode-upi',
    user_id: 'u1',
    name: 'UPI',
    account_id: null,
    icon: null,
    sort_order: 0,
    created_at: 't0',
    updated_at: 't0',
  };
}

/** Match WHERE filters only — ORDER BY may mention `account_id IS NULL`. */
function whereSql(sql: string): string {
  return sql.split(/ORDER\s+BY/i)[0] ?? sql;
}

function filterByAccountId<T extends { user_id: string; account_id: string | null }>(
  sql: string,
  rows: T[],
  userId: string,
): T[] {
  const where = whereSql(sql);
  const notNull = /account_id\s+IS\s+NOT\s+NULL/i.test(where);
  const isNull = /account_id\s+IS\s+NULL/i.test(where) && !notNull;
  return rows.filter((r) => {
    if (r.user_id !== userId) return false;
    if (isNull) return r.account_id == null;
    if (notNull) return r.account_id != null;
    return true;
  });
}

/**
 * Owning account from the SELECT list. Income must use inflow; if production
 * dropped that CASE, this falls back to outflow so the income-owner test fails.
 */
function ownerFromSql(
  sql: string,
  row: {
    type: string;
    inflow_account_id: string | null;
    outflow_account_id: string | null;
  },
): string | null {
  if (/type = 'income' THEN \w+\.inflow_account_id/i.test(sql)) {
    return row.type === 'income' ? row.inflow_account_id : row.outflow_account_id;
  }
  return row.outflow_account_id;
}

function countFromSql(
  sql: string,
  userId: string,
  tables: {
    modes: ModeRow[];
    tags: TagRow[];
    categories: CatRow[];
    subcategories: SubRow[];
  },
): number {
  const distinct = /COUNT\s*\(\s*DISTINCT/i.test(sql);
  let rows: {
    user_id: string;
    account_id: string | null;
    name?: string;
    kind?: string;
    category_id?: string;
  }[];
  if (/FROM\s+payment_modes/i.test(sql)) rows = tables.modes;
  else if (/FROM\s+tags\b/i.test(sql)) rows = tables.tags;
  else if (/FROM\s+subcategories/i.test(sql)) rows = tables.subcategories;
  else if (/FROM\s+categories/i.test(sql)) rows = tables.categories;
  else {
    throw new Error(`Unhandled COUNT SQL in mock: ${sql}`);
  }
  const filtered = filterByAccountId(sql, rows, userId);
  if (!distinct) return filtered.length;
  const keys = new Set(
    filtered.map((r) => {
      if (/kind\s*\|\|/i.test(sql)) {
        return `${r.kind}|${(r.name ?? '').toLowerCase()}`;
      }
      if (/category_id\s*\|\|/i.test(sql)) {
        return `${r.category_id}|${(r.name ?? '').toLowerCase()}`;
      }
      return (r.name ?? '').toLowerCase();
    }),
  );
  return keys.size;
}

function createConversionDb(seed?: {
  accounts?: AccountRow[];
  modes?: ModeRow[];
  tags?: TagRow[];
  categories?: CatRow[];
  subcategories?: SubRow[];
  transactions?: TxnRow[];
  transactionTags?: LinkRow[];
  recurring?: RecRow[];
  recurringTags?: RecLinkRow[];
  budgets?: BudgetRow[];
  scopes?: Partial<Record<string, Scope>>;
}) {
  const accounts = (seed?.accounts ?? [
    accountRow('acc-a', 0),
    accountRow('acc-b', 1),
    accountRow('acc-arch', 2, { is_archived: 1 }),
  ]).map((row) => ({ ...row }));
  const modes = (seed?.modes ?? [defaultUpi()]).map((row) => ({ ...row }));
  const tags = (seed?.tags ?? []).map((row) => ({ ...row }));
  const categories = (seed?.categories ?? []).map((row) => ({ ...row }));
  const subcategories = (seed?.subcategories ?? []).map((row) => ({ ...row }));
  const transactions = (seed?.transactions ?? []).map((row) => ({ ...row }));
  const transactionTags = (seed?.transactionTags ?? []).map((row) => ({
    ...row,
  }));
  const recurring = (seed?.recurring ?? []).map((row) => ({ ...row }));
  const recurringTags = (seed?.recurringTags ?? []).map((row) => ({ ...row }));
  const budgets = (seed?.budgets ?? []).map((row) => ({ ...row }));
  const scopes: Record<string, Scope> = {
    payment_mode: 'global',
    cashback_rate: 'global',
    tag: 'global',
    payee: 'global',
    category: 'global',
    subcategory: 'global',
    ...seed?.scopes,
  };

  const db = {
    async getAllAsync<T>(sql: string, ...params: unknown[]): Promise<T[]> {
      if (/SELECT\s+COUNT/i.test(sql)) {
        const userId = params[0] as string;
        return [{ c: countFromSql(sql, userId, { modes, tags, categories, subcategories }) }] as T[];
      }
      if (sql.includes('FROM accounts a') || sql.includes('FROM accounts')) {
        const userId = params[0] as string;
        return accounts
          .filter((a) => a.user_id === userId && a.is_archived === 0)
          .map((a) => ({ ...a, is_credit_card: a.is_credit_card ?? 0 })) as T[];
      }
      if (sql.includes('FROM master_scope_settings')) {
        const userId = params[0] as string;
        return Object.entries(scopes).map(([master_type, scope]) => ({
          user_id: userId,
          master_type,
          scope,
        })) as T[];
      }
      if (sql.includes('FROM transaction_tags')) {
        const userId = params[0] as string;
        return transactionTags
          .filter((link) => link.user_id === userId)
          .map((link) => {
            const t = transactions.find((tx) => tx.id === link.transaction_id);
            return {
              transaction_id: link.transaction_id,
              tag_id: link.tag_id,
              owner: t ? ownerFromSql(sql, t) : null,
            };
          }) as T[];
      }
      if (sql.includes('FROM recurring_template_tags')) {
        const userId = params[0] as string;
        return recurringTags
          .filter((link) => link.user_id === userId)
          .map((link) => {
            const r = recurring.find((row) => row.id === link.template_id);
            return {
              template_id: link.template_id,
              tag_id: link.tag_id,
              owner: r ? ownerFromSql(sql, r) : null,
            };
          }) as T[];
      }
      if (/FROM\s+payment_modes/i.test(sql)) {
        const userId = params[0] as string;
        return filterByAccountId(sql, modes, userId) as T[];
      }
      if (/FROM\s+tags\b/i.test(sql)) {
        const userId = params[0] as string;
        return filterByAccountId(sql, tags, userId)
          .slice()
          .sort(
            (a, b) =>
              (a.account_id == null ? 0 : 1) - (b.account_id == null ? 0 : 1) ||
              (a.account_id ?? '').localeCompare(b.account_id ?? '') ||
              a.sort_order - b.sort_order ||
              a.name.toLowerCase().localeCompare(b.name.toLowerCase()),
          ) as T[];
      }
      if (/FROM\s+subcategories/i.test(sql)) {
        const userId = params[0] as string;
        return filterByAccountId(sql, subcategories, userId) as T[];
      }
      if (/FROM\s+categories/i.test(sql)) {
        const userId = params[0] as string;
        return filterByAccountId(sql, categories, userId) as T[];
      }
      if (/FROM\s+transactions/i.test(sql)) {
        const userId = params[0] as string;
        let rows = transactions.filter((t) => t.user_id === userId);
        if (/payment_mode_id\s+IS\s+NOT\s+NULL/i.test(sql)) {
          rows = rows.filter((t) => t.payment_mode_id != null);
        }
        return rows.map((t) => ({
          ...t,
          fk: t.payment_mode_id,
          owner: ownerFromSql(sql, t),
        })) as T[];
      }
      if (/FROM\s+recurring_templates/i.test(sql)) {
        const userId = params[0] as string;
        let rows = recurring.filter((r) => r.user_id === userId);
        if (/payment_mode_id\s+IS\s+NOT\s+NULL/i.test(sql)) {
          rows = rows.filter((r) => r.payment_mode_id != null);
        }
        return rows.map((r) => ({
          ...r,
          fk: r.payment_mode_id,
          owner: ownerFromSql(sql, r),
        })) as T[];
      }
      throw new Error(`Unhandled getAllAsync SQL in mock: ${sql}`);
    },
    async getFirstAsync<T>(
      sql: string,
      ...params: unknown[]
    ): Promise<T | null> {
      if (sql.includes('FROM master_scope_settings')) {
        const [userId, masterType] = params as [string, string];
        if (userId !== 'u1') return null;
        const scope = scopes[masterType];
        return (scope ? ({ scope } as T) : null);
      }
      if (/SELECT\s+COUNT/i.test(sql)) {
        const userId = params[0] as string;
        return { c: countFromSql(sql, userId, { modes, tags, categories, subcategories }) } as T;
      }
      throw new Error(`Unhandled getFirstAsync SQL in mock: ${sql}`);
    },
    async runAsync(sql: string, ...params: unknown[]) {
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
      if (sql.startsWith('INSERT INTO tags')) {
        const [id, userId, name, accountId, sortOrder, createdAt, updatedAt] =
          params as [
            string,
            string,
            string,
            string | null,
            number,
            string,
            string,
          ];
        tags.push({
          id,
          user_id: userId,
          name,
          account_id: accountId,
          sort_order: sortOrder,
          created_at: createdAt,
          updated_at: updatedAt,
        });
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('UPDATE master_scope_settings')) {
        const [next, , , masterType] = params as [Scope, string, string, string];
        scopes[masterType] = next;
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('UPDATE transaction_tags SET tag_id')) {
        if (sql.includes('AND transaction_id')) {
          const [cloneId, userId, txId, oldTagId] = params as [
            string,
            string,
            string,
            string,
          ];
          const row = transactionTags.find(
            (r) =>
              r.user_id === userId &&
              r.transaction_id === txId &&
              r.tag_id === oldTagId,
          );
          if (row) row.tag_id = cloneId;
        } else {
          const [survivorId, userId, oldId] = params as [string, string, string];
          for (const row of transactionTags) {
            if (row.user_id === userId && row.tag_id === oldId) {
              row.tag_id = survivorId;
            }
          }
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('UPDATE recurring_template_tags SET tag_id')) {
        if (sql.includes('AND template_id')) {
          const [cloneId, userId, templateId, oldTagId] = params as [
            string,
            string,
            string,
            string,
          ];
          const row = recurringTags.find(
            (r) =>
              r.user_id === userId &&
              r.template_id === templateId &&
              r.tag_id === oldTagId,
          );
          if (row) row.tag_id = cloneId;
        } else {
          const [survivorId, userId, oldId] = params as [string, string, string];
          for (const row of recurringTags) {
            if (row.user_id === userId && row.tag_id === oldId) {
              row.tag_id = survivorId;
            }
          }
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.includes('UPDATE transactions SET payment_mode_id')) {
        if (sql.includes('AND payment_mode_id = ?')) {
          const [survivorId, , userId, oldId] = params as [
            string,
            string,
            string,
            string,
          ];
          for (const row of transactions) {
            if (row.user_id === userId && row.payment_mode_id === oldId) {
              row.payment_mode_id = survivorId;
            }
          }
        } else {
          const [modeId, , userId, txId] = params as [
            string,
            string,
            string,
            string,
          ];
          const row = transactions.find(
            (t) => t.user_id === userId && t.id === txId,
          );
          if (row) row.payment_mode_id = modeId;
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.includes('UPDATE recurring_templates SET payment_mode_id')) {
        if (sql.includes('AND payment_mode_id = ?')) {
          const [survivorId, , userId, oldId] = params as [
            string,
            string,
            string,
            string,
          ];
          for (const row of recurring) {
            if (row.user_id === userId && row.payment_mode_id === oldId) {
              row.payment_mode_id = survivorId;
            }
          }
        } else {
          const [modeId, , userId, recId] = params as [
            string,
            string,
            string,
            string,
          ];
          const row = recurring.find(
            (r) => r.user_id === userId && r.id === recId,
          );
          if (row) row.payment_mode_id = modeId;
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('UPDATE tags')) {
        const [sortOrder, updatedAt, userId, id] = params as [
          number,
          string,
          string,
          string,
        ];
        const row = tags.find((t) => t.user_id === userId && t.id === id);
        if (row) {
          row.account_id = null;
          row.sort_order = sortOrder;
          row.updated_at = updatedAt;
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('UPDATE payment_modes')) {
        const [sortOrder, updatedAt, userId, id] = params as [
          number,
          string,
          string,
          string,
        ];
        const row = modes.find((m) => m.user_id === userId && m.id === id);
        if (row) {
          row.account_id = null;
          row.sort_order = sortOrder;
          row.updated_at = updatedAt;
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('DELETE FROM transaction_tags')) {
        if (sql.includes('transaction_id IN')) {
          const [userId, oldId, , survivorId] = params as [
            string,
            string,
            string,
            string,
          ];
          const survivorTx = new Set(
            transactionTags
              .filter((r) => r.user_id === userId && r.tag_id === survivorId)
              .map((r) => r.transaction_id),
          );
          for (let i = transactionTags.length - 1; i >= 0; i -= 1) {
            const row = transactionTags[i]!;
            if (
              row.user_id === userId &&
              row.tag_id === oldId &&
              survivorTx.has(row.transaction_id)
            ) {
              transactionTags.splice(i, 1);
            }
          }
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('DELETE FROM recurring_template_tags')) {
        if (sql.includes('template_id IN')) {
          const [userId, oldId, , survivorId] = params as [
            string,
            string,
            string,
            string,
          ];
          const survivorRec = new Set(
            recurringTags
              .filter((r) => r.user_id === userId && r.tag_id === survivorId)
              .map((r) => r.template_id),
          );
          for (let i = recurringTags.length - 1; i >= 0; i -= 1) {
            const row = recurringTags[i]!;
            if (
              row.user_id === userId &&
              row.tag_id === oldId &&
              survivorRec.has(row.template_id)
            ) {
              recurringTags.splice(i, 1);
            }
          }
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('DELETE FROM tags')) {
        deleteMasterRows(sql, params, tags);
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('DELETE FROM payment_modes')) {
        deleteMasterRows(sql, params, modes);
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('DELETE FROM subcategories')) {
        deleteMasterRows(sql, params, subcategories);
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('DELETE FROM categories')) {
        deleteMasterRows(sql, params, categories);
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('DELETE FROM budgets')) {
        const userId = params[0] as string;
        for (let i = budgets.length - 1; i >= 0; i -= 1) {
          if (budgets[i]!.user_id === userId) budgets.splice(i, 1);
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      throw new Error(`Unhandled runAsync SQL in mock: ${sql}`);
    },
  };

  return {
    db: db as unknown as AppDatabase,
    accounts,
    modes,
    tags,
    categories,
    subcategories,
    transactions,
    transactionTags,
    recurring,
    recurringTags,
    budgets,
  };
}

function deleteMasterRows(
  sql: string,
  params: unknown[],
  rows: { user_id: string; id: string; account_id: string | null }[],
): void {
  if (sql.includes('AND id = ?')) {
    const [userId, id] = params as [string, string];
    const idx = rows.findIndex((r) => r.user_id === userId && r.id === id);
    if (idx >= 0) rows.splice(idx, 1);
    return;
  }
  const userId = params[0] as string;
  const notNull = /account_id\s+IS\s+NOT\s+NULL/i.test(sql);
  const isNull = /account_id\s+IS\s+NULL/i.test(sql) && !notNull;
  for (let i = rows.length - 1; i >= 0; i -= 1) {
    const row = rows[i]!;
    if (row.user_id !== userId) continue;
    if (isNull && row.account_id != null) continue;
    if (notNull && row.account_id == null) continue;
    rows.splice(i, 1);
  }
}

function foodTagWorld() {
  return createConversionDb({
    tags: [
      {
        id: 'tag-food',
        user_id: 'u1',
        name: 'Food',
        account_id: null,
        sort_order: 0,
        created_at: 't0',
        updated_at: 't0',
      },
    ],
    transactions: [
      {
        id: 'tx1',
        user_id: 'u1',
        type: 'expense',
        outflow_account_id: 'acc-a',
        inflow_account_id: null,
        payment_mode_id: null,
        category_id: null,
        subcategory_id: null,
      },
      {
        id: 'tx2',
        user_id: 'u1',
        type: 'expense',
        outflow_account_id: 'acc-b',
        inflow_account_id: null,
        payment_mode_id: null,
        category_id: null,
        subcategory_id: null,
      },
    ],
    transactionTags: [
      { user_id: 'u1', transaction_id: 'tx1', tag_id: 'tag-food' },
      { user_id: 'u1', transaction_id: 'tx2', tag_id: 'tag-food' },
    ],
    recurring: [
      {
        id: 'rec-a',
        user_id: 'u1',
        type: 'expense',
        outflow_account_id: 'acc-a',
        inflow_account_id: null,
        payment_mode_id: null,
      },
    ],
    recurringTags: [
      { user_id: 'u1', template_id: 'rec-a', tag_id: 'tag-food' },
    ],
  });
}

describe('getScopeConversionPreview', () => {
  beforeEach(() => {
    mockIdSeq = 0;
    jest.mocked(clearAllPaints).mockClear();
  });

  it('payment_mode global: 2 live accounts, 1 global UPI', async () => {
    const { db } = createConversionDb();
    const preview = await getScopeConversionPreview(db, 'u1', 'payment_mode');
    expect(preview).toEqual({
      accountCount: 2,
      masterCount: 1,
      uniqueCount: 1,
    });
  });

  it('payment_mode account-wise: clone-per-account count, unique by name', async () => {
    const { db } = createConversionDb();
    await convertMasterScope(db, 'u1', 'payment_mode', 'account_wise');
    const preview = await getScopeConversionPreview(db, 'u1', 'payment_mode');
    expect(preview).toEqual({
      accountCount: 2,
      masterCount: 2,
      uniqueCount: 1,
    });
  });

  it('archived account is not in accountCount', async () => {
    const store = createConversionDb();
    expect(store.accounts.some((a) => a.is_archived === 1)).toBe(true);
    const preview = await getScopeConversionPreview(
      store.db,
      'u1',
      'payment_mode',
    );
    expect(preview.accountCount).toBe(2);
  });

  it('category family global sums categories + subcategories', async () => {
    const { db } = createConversionDb({
      categories: [
        {
          id: 'cat-food',
          user_id: 'u1',
          name: 'Food',
          kind: 'expense',
          account_id: null,
          is_system: 0,
          is_investment: 0,
          icon: null,
          sort_order: 0,
        },
        {
          id: 'cat-salary',
          user_id: 'u1',
          name: 'Salary',
          kind: 'income',
          account_id: null,
          is_system: 0,
          is_investment: 0,
          icon: null,
          sort_order: 1,
        },
      ],
      subcategories: [
        {
          id: 'sub-groc',
          user_id: 'u1',
          category_id: 'cat-food',
          name: 'Groceries',
          account_id: null,
          icon: null,
          sort_order: 0,
        },
      ],
    });
    const preview = await getScopeConversionPreview(db, 'u1', 'category');
    expect(preview).toMatchObject({
      accountCount: 2,
      masterCount: 3,
      uniqueCount: 3,
      categoryCount: 2,
      subcategoryCount: 1,
    });
  });

  it('empty masters: counts are 0, live accounts still listed', async () => {
    const { db } = createConversionDb({ modes: [], categories: [], subcategories: [] });
    const payment = await getScopeConversionPreview(db, 'u1', 'payment_mode');
    expect(payment).toEqual({
      accountCount: 2,
      masterCount: 0,
      uniqueCount: 0,
    });
    const family = await getScopeConversionPreview(db, 'u1', 'category');
    expect(family).toMatchObject({
      accountCount: 2,
      masterCount: 0,
      uniqueCount: 0,
      categoryCount: 0,
      subcategoryCount: 0,
    });
  });
});

describe('tag scope conversion', () => {
  beforeEach(() => {
    mockIdSeq = 0;
    jest.mocked(clearAllPaints).mockClear();
  });

  it('Global → Account-wise clones per account and re-points txn/recurring tags', async () => {
    const store = foodTagWorld();
    await convertMasterScope(store.db, 'u1', 'tag', 'account_wise');

    expect(await getMasterScope(store.db, 'u1', 'tag')).toBe('account_wise');
    expect(store.tags.some((t) => t.account_id == null)).toBe(false);
    const cloneA = store.tags.find((t) => t.account_id === 'acc-a');
    const cloneB = store.tags.find((t) => t.account_id === 'acc-b');
    expect(cloneA?.name).toBe('Food');
    expect(cloneB?.name).toBe('Food');
    expect(cloneA?.id).not.toBe(cloneB?.id);
    expect(store.tags).toHaveLength(2);

    expect(
      store.transactionTags.find((l) => l.transaction_id === 'tx1')?.tag_id,
    ).toBe(cloneA?.id);
    expect(
      store.transactionTags.find((l) => l.transaction_id === 'tx2')?.tag_id,
    ).toBe(cloneB?.id);
    expect(store.recurringTags[0]?.tag_id).toBe(cloneA?.id);
    expect(store.tags.some((t) => t.id === 'tag-food')).toBe(false);
  });

  it('Account-wise → Global merges tags by lower(name) to one global', async () => {
    const store = foodTagWorld();
    await convertMasterScope(store.db, 'u1', 'tag', 'account_wise');
    await convertMasterScope(store.db, 'u1', 'tag', 'global');

    expect(await getMasterScope(store.db, 'u1', 'tag')).toBe('global');
    const globals = store.tags.filter((t) => t.account_id == null);
    expect(globals).toHaveLength(1);
    expect(globals[0]!.name).toBe('Food');
    expect(store.tags.filter((t) => t.account_id != null)).toHaveLength(0);
    const survivor = globals[0]!.id;
    expect(
      store.transactionTags.map((l) => l.tag_id).every((id) => id === survivor),
    ).toBe(true);
    expect(store.recurringTags[0]?.tag_id).toBe(survivor);
  });
});

describe('payment_mode owner FKs', () => {
  beforeEach(() => {
    mockIdSeq = 0;
    jest.mocked(clearAllPaints).mockClear();
  });

  it('income txn re-points payment_mode_id to the inflow account clone', async () => {
    const store = createConversionDb({
      transactions: [
        {
          id: 'tx-exp',
          user_id: 'u1',
          type: 'expense',
          outflow_account_id: 'acc-a',
          inflow_account_id: null,
          payment_mode_id: 'mode-upi',
          category_id: null,
          subcategory_id: null,
        },
        {
          id: 'tx-inc',
          user_id: 'u1',
          type: 'income',
          outflow_account_id: 'acc-a',
          inflow_account_id: 'acc-b',
          payment_mode_id: 'mode-upi',
          category_id: null,
          subcategory_id: null,
        },
      ],
    });
    await convertMasterScope(store.db, 'u1', 'payment_mode', 'account_wise');
    const cloneA = store.modes.find((m) => m.account_id === 'acc-a')!;
    const cloneB = store.modes.find((m) => m.account_id === 'acc-b')!;
    expect(
      store.transactions.find((t) => t.id === 'tx-exp')?.payment_mode_id,
    ).toBe(cloneA.id);
    expect(
      store.transactions.find((t) => t.id === 'tx-inc')?.payment_mode_id,
    ).toBe(cloneB.id);
  });

  it('recurring template payment_mode_id is re-pointed to the owner clone', async () => {
    const store = createConversionDb({
      recurring: [
        {
          id: 'rec-a',
          user_id: 'u1',
          type: 'expense',
          outflow_account_id: 'acc-a',
          inflow_account_id: null,
          payment_mode_id: 'mode-upi',
        },
      ],
    });
    await convertMasterScope(store.db, 'u1', 'payment_mode', 'account_wise');
    const cloneA = store.modes.find((m) => m.account_id === 'acc-a')!;
    expect(store.recurring[0]?.payment_mode_id).toBe(cloneA.id);
  });
});

describe('convert edge cases', () => {
  beforeEach(() => {
    mockIdSeq = 0;
    jest.mocked(clearAllPaints).mockClear();
  });

  it('zero accounts: payment_mode → account_wise only flips the flag', async () => {
    const store = createConversionDb({ accounts: [] });
    await convertMasterScope(store.db, 'u1', 'payment_mode', 'account_wise');
    expect(await getMasterScope(store.db, 'u1', 'payment_mode')).toBe(
      'account_wise',
    );
    expect(store.modes).toHaveLength(1);
    expect(store.modes[0]!.id).toBe('mode-upi');
    expect(store.modes[0]!.account_id).toBeNull();
  });

  it('category → account_wise deletes that user budgets', async () => {
    const store = createConversionDb({
      budgets: [
        { id: 'b1', user_id: 'u1' },
        { id: 'b-other', user_id: 'u2' },
      ],
    });
    await convertMasterScope(store.db, 'u1', 'category', 'account_wise');
    expect(store.budgets.map((b) => b.id)).toEqual(['b-other']);
    expect(await getMasterScope(store.db, 'u1', 'category')).toBe(
      'account_wise',
    );
    expect(await getMasterScope(store.db, 'u1', 'subcategory')).toBe(
      'account_wise',
    );
  });

  it('category family already account_wise does not wipe budgets', async () => {
    const store = createConversionDb({
      budgets: [{ id: 'b1', user_id: 'u1' }],
      scopes: { category: 'account_wise', subcategory: 'account_wise' },
    });
    await convertMasterScope(store.db, 'u1', 'category', 'account_wise');
    expect(store.budgets).toEqual([{ id: 'b1', user_id: 'u1' }]);
  });
});
