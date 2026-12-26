import {
  countSubcategoriesByCategory,
  createCategory,
  deleteCategory,
  getOthersCategory,
  listCategories,
  reorderCategories,
  sortCategoriesAlphabetically,
  updateCategory,
} from '../categories';
import {
  createPayee,
  listPayees,
  reorderPayees,
  sortPayeesAlphabetically,
  updatePayee,
} from '../payees';
import {
  createPaymentMode,
  deletePaymentMode,
  listPaymentModes,
  reorderPaymentModes,
  sortPaymentModesAlphabetically,
  updatePaymentMode,
} from '../paymentModes';
import {
  createSubcategory,
  deleteSubcategory,
  listSubcategories,
  sortSubcategoriesAlphabetically,
} from '../subcategories';
import {
  createTag,
  deleteTag,
  listTags,
  reorderTags,
  sortTagsAlphabetically,
  updateTag,
} from '../tags';
import type { AppDatabase } from '../dbWrite';
import {
  readAccountLedgerMemoryCache,
  writeAccountLedgerMemoryCache,
} from '../accountLedgerMemoryCache';
import {
  readCardsHubPaintCache,
  writeCardsHubPaintCache,
} from '../cardsHubPaintCache';
import {
  readGlobalRecentPaintCache,
  writeGlobalRecentPaintCache,
} from '../globalRecentPaintCache';
import {
  readHomeMoneyPaintCache,
  writeHomeMoneyPaintCache,
} from '../homeMoneyPaintCache';
import { getPaintEpoch, resetPaintEpochForTests } from '../paintEpoch';
import {
  clearAllPaints,
  resetAccountBooksInvalidationListenersForTests,
  subscribeAccountBooksInvalidation,
} from '../paintInvalidation';
import type { AccountLedger } from '../transactions';

jest.mock('expo-crypto', () => {
  let n = 0;
  return {
    randomUUID: jest.fn(() => {
      n += 1;
      return `id-${n}`;
    }),
  };
});

type CatRow = {
  id: string;
  user_id: string;
  name: string;
  kind: 'income' | 'expense';
  account_id: string | null;
  is_system: number;
  is_investment: number;
  icon: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

type SubRow = {
  id: string;
  user_id: string;
  category_id: string;
  name: string;
  account_id: string | null;
  icon: string | null;
  sort_order: number;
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

type PayeeRow = {
  id: string;
  user_id: string;
  name: string;
  account_id: string | null;
  icon: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

type TxnRow = {
  user_id: string;
  category_id: string | null;
  subcategory_id: string | null;
  payment_mode_id: string | null;
  updated_at?: string;
};

function createMemoryDb() {
  const categories: CatRow[] = [];
  const subcategories: SubRow[] = [];
  const modes: ModeRow[] = [];
  const tags: TagRow[] = [];
  const payees: PayeeRow[] = [];
  const transactions: TxnRow[] = [];
  let inTransaction = false;

  const db = {
    isInTransactionSync() {
      return inTransaction;
    },

    async execAsync(sql: string) {
      const n = sql.trim().toUpperCase();
      if (n.startsWith('BEGIN')) {
        inTransaction = true;
        return;
      }
      if (n === 'COMMIT') {
        inTransaction = false;
        return;
      }
      if (n === 'ROLLBACK') {
        if (!inTransaction) throw new Error('cannot rollback');
        inTransaction = false;
      }
    },

    async getAllAsync<T>(sql: string, ...params: unknown[]): Promise<T[]> {
      if (sql.includes('FROM categories')) {
        const userId = params[0] as string;
        const kindFilter = sql.includes('AND kind = ?')
          ? (params[1] as string)
          : null;
        return categories
          .filter(
            (c) =>
              c.user_id === userId &&
              c.account_id === null &&
              (kindFilter == null || c.kind === kindFilter),
          )
          .sort(
            (a, b) =>
              a.sort_order - b.sort_order ||
              a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
          ) as T[];
      }
      if (sql.includes('FROM subcategories') && sql.includes('GROUP BY')) {
        const [userId] = params as [string];
        const counts = new Map<string, number>();
        for (const s of subcategories) {
          if (s.user_id !== userId || s.account_id !== null) continue;
          counts.set(s.category_id, (counts.get(s.category_id) ?? 0) + 1);
        }
        return Array.from(counts.entries()).map(([category_id, c]) => ({
          category_id,
          c,
        })) as T[];
      }
      if (sql.includes('FROM subcategories')) {
        const [userId, categoryId] = params as [string, string];
        return subcategories
          .filter(
            (s) =>
              s.user_id === userId &&
              s.category_id === categoryId &&
              s.account_id === null,
          )
          .sort(
            (a, b) =>
              a.sort_order - b.sort_order ||
              a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
          ) as T[];
      }
      if (sql.includes('FROM payment_modes')) {
        const [userId] = params as [string];
        return modes
          .filter((m) => m.user_id === userId && m.account_id === null)
          .sort(
            (a, b) =>
              a.sort_order - b.sort_order ||
              a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
          ) as T[];
      }
      if (sql.includes('FROM tags')) {
        const [userId] = params as [string];
        return tags
          .filter((t) => t.user_id === userId && t.account_id === null)
          .sort(
            (a, b) =>
              a.sort_order - b.sort_order ||
              a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
          ) as T[];
      }
      if (sql.includes('FROM payees')) {
        const [userId] = params as [string];
        return payees
          .filter((p) => p.user_id === userId && p.account_id === null)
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
      if (sql.includes('COUNT(*)') && sql.includes('FROM transactions')) {
        const [userId, id] = params as [string, string];
        if (sql.includes('category_id')) {
          return {
            c: transactions.filter(
              (t) => t.user_id === userId && t.category_id === id,
            ).length,
          } as T;
        }
        if (sql.includes('subcategory_id')) {
          return {
            c: transactions.filter(
              (t) => t.user_id === userId && t.subcategory_id === id,
            ).length,
          } as T;
        }
        if (sql.includes('payment_mode_id')) {
          return {
            c: transactions.filter(
              (t) => t.user_id === userId && t.payment_mode_id === id,
            ).length,
          } as T;
        }
      }
      if (sql.includes('COUNT(*)') && sql.includes('FROM subcategories')) {
        const [userId, categoryId] = params as [string, string];
        return {
          c: subcategories.filter(
            (s) =>
              s.user_id === userId &&
              s.category_id === categoryId &&
              s.account_id === null,
          ).length,
        } as T;
      }
      if (sql.includes('FROM categories') && sql.includes('is_system = 1')) {
        const [userId, kind] = params as [string, string];
        const row = categories.find(
          (c) =>
            c.user_id === userId &&
            c.kind === kind &&
            c.is_system === 1 &&
            c.name === 'Others' &&
            c.account_id === null,
        );
        return (row as T) ?? null;
      }
      if (sql.includes('FROM categories')) {
        const [userId, id] = params as [string, string];
        const row = categories.find((c) => c.user_id === userId && c.id === id);
        return (row as T) ?? null;
      }
      if (sql.includes('FROM subcategories')) {
        const [userId, id] = params as [string, string];
        const row = subcategories.find(
          (s) => s.user_id === userId && s.id === id,
        );
        return (row as T) ?? null;
      }
      if (sql.includes('FROM payment_modes')) {
        const [userId, id] = params as [string, string];
        const row = modes.find((m) => m.user_id === userId && m.id === id);
        return (row as T) ?? null;
      }
      if (sql.includes('FROM tags')) {
        const [userId, id] = params as [string, string];
        const row = tags.find((t) => t.user_id === userId && t.id === id);
        return (row as T) ?? null;
      }
      if (sql.includes('FROM payees')) {
        const [userId, id] = params as [string, string];
        const row = payees.find((p) => p.user_id === userId && p.id === id);
        return (row as T) ?? null;
      }
      return null;
    },

    async runAsync(sql: string, ...params: unknown[]) {
      if (sql.startsWith('INSERT INTO categories')) {
        // create: id,user,name,kind,accountId,isInvestment,icon,sort,created,updated
        // system Others: id,user,name,kind,icon,sort,created,updated (account NULL, system 1, inv 0 literals)
        const isSystemPath = /VALUES \(\?, \?, \?, \?, NULL, 1,/.test(sql);
        let id: string;
        let userId: string;
        let name: string;
        let kind: 'income' | 'expense';
        let icon: string | null;
        let sortOrder: number;
        let createdAt: string;
        let updatedAt: string;
        let isInvestment = 0;
        let accountId: string | null = null;
        if (isSystemPath) {
          [id, userId, name, kind, icon, sortOrder, createdAt, updatedAt] =
            params as [
              string,
              string,
              string,
              'income' | 'expense',
              string | null,
              number,
              string,
              string,
            ];
        } else {
          let isInv: number;
          [
            id,
            userId,
            name,
            kind,
            accountId,
            isInv,
            icon,
            sortOrder,
            createdAt,
            updatedAt,
          ] = params as [
            string,
            string,
            string,
            'income' | 'expense',
            string | null,
            number,
            string | null,
            number,
            string,
            string,
          ];
          isInvestment = isInv ? 1 : 0;
        }
        const systemFlag = isSystemPath ? 1 : 0;
        const dup = categories.some(
          (c) =>
            c.user_id === userId &&
            c.kind === kind &&
            c.name.toLowerCase() === name.toLowerCase() &&
            c.account_id === accountId,
        );
        if (dup) throw new Error('UNIQUE constraint failed');
        categories.push({
          id,
          user_id: userId,
          name,
          kind,
          account_id: accountId,
          is_system: systemFlag,
          is_investment: isInvestment,
          icon: icon as string | null,
          sort_order: sortOrder,
          created_at: createdAt,
          updated_at: updatedAt,
        });
        return { changes: 1, lastInsertRowId: 0 };
      }

      if (sql.startsWith('UPDATE categories') && sql.includes('is_investment')) {
        const [name, kind, icon, isInv, , userId, id] = params as [
          string,
          'income' | 'expense',
          string | null,
          number,
          string,
          string,
          string,
        ];
        const row = categories.find((c) => c.user_id === userId && c.id === id);
        if (row) {
          row.name = name;
          row.kind = kind;
          row.icon = icon;
          row.is_investment = isInv ? 1 : 0;
        }
        return { changes: 1, lastInsertRowId: 0 };
      }

      if (sql.startsWith('INSERT INTO subcategories')) {
        const [
          id,
          userId,
          categoryId,
          name,
          icon,
          sortOrder,
          createdAt,
          updatedAt,
        ] = params as [
          string,
          string,
          string,
          string,
          string | null,
          number,
          string,
          string,
        ];
        const dup = subcategories.some(
          (s) =>
            s.user_id === userId &&
            s.category_id === categoryId &&
            s.name.toLowerCase() === name.toLowerCase(),
        );
        if (dup) throw new Error('UNIQUE constraint failed');
        subcategories.push({
          id,
          user_id: userId,
          category_id: categoryId,
          name,
          account_id: null,
          icon,
          sort_order: sortOrder,
          created_at: createdAt,
          updated_at: updatedAt,
        });
        return { changes: 1, lastInsertRowId: 0 };
      }

      if (sql.startsWith('INSERT INTO payment_modes')) {
        // id, user_id, name, account_id, icon, sort_order, created_at, updated_at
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
        const dup = modes.some(
          (m) =>
            m.user_id === userId &&
            m.name.toLowerCase() === name.toLowerCase() &&
            m.account_id === accountId,
        );
        if (dup) throw new Error('UNIQUE constraint failed');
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
        // id, user_id, name, account_id, sort_order, created_at, updated_at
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
        const dup = tags.some(
          (t) =>
            t.user_id === userId &&
            t.name.toLowerCase() === name.toLowerCase() &&
            t.account_id === accountId,
        );
        if (dup) throw new Error('UNIQUE constraint failed');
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

      if (sql.startsWith('INSERT INTO payees')) {
        // id, user_id, name, account_id, icon, sort_order, created_at, updated_at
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
        const dup = payees.some(
          (p) =>
            p.user_id === userId &&
            p.name.toLowerCase() === name.toLowerCase() &&
            p.account_id === accountId,
        );
        if (dup) throw new Error('UNIQUE constraint failed');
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

      if (sql.startsWith('UPDATE payment_modes SET name')) {
        const [name, icon, , userId, id] = params as [
          string,
          string | null,
          string,
          string,
          string,
        ];
        const row = modes.find((m) => m.user_id === userId && m.id === id);
        if (row) {
          row.name = name;
          row.icon = icon;
        }
        return { changes: 1, lastInsertRowId: 0 };
      }

      if (sql.startsWith('UPDATE payees SET name')) {
        const [name, icon, , userId, id] = params as [
          string,
          string | null,
          string,
          string,
          string,
        ];
        const row = payees.find((p) => p.user_id === userId && p.id === id);
        if (row) {
          row.name = name;
          row.icon = icon;
        }
        return { changes: 1, lastInsertRowId: 0 };
      }

      if (sql.startsWith('UPDATE tags SET name')) {
        const [name, , userId, id] = params as [string, string, string, string];
        const row = tags.find((t) => t.user_id === userId && t.id === id);
        if (row) row.name = name;
        return { changes: 1, lastInsertRowId: 0 };
      }

      if (sql.includes('UPDATE transactions')) {
        // Category reassign → Others
        if (
          sql.includes('SET category_id = ?') &&
          sql.includes('subcategory_id = NULL')
        ) {
          const [othersId, , userId, catId] = params as [
            string,
            string,
            string,
            string,
          ];
          for (const t of transactions) {
            if (t.user_id === userId && t.category_id === catId) {
              t.category_id = othersId;
              t.subcategory_id = null;
            }
          }
          return { changes: 1, lastInsertRowId: 0 };
        }
        // Subcategory clear by id
        if (
          sql.includes('SET subcategory_id = NULL') &&
          sql.includes('AND subcategory_id = ?')
        ) {
          const [, userId, subId] = params as [string, string, string];
          for (const t of transactions) {
            if (t.user_id === userId && t.subcategory_id === subId) {
              t.subcategory_id = null;
            }
          }
          return { changes: 1, lastInsertRowId: 0 };
        }
        // Payment mode clear
        if (sql.includes('payment_mode_id = NULL')) {
          const [, userId, modeId] = params as [string, string, string];
          for (const t of transactions) {
            if (t.user_id === userId && t.payment_mode_id === modeId) {
              t.payment_mode_id = null;
            }
          }
          return { changes: 1, lastInsertRowId: 0 };
        }
      }

      if (sql.includes('UPDATE recurring_templates')) {
        return { changes: 0, lastInsertRowId: 0 };
      }

      if (sql.startsWith('DELETE FROM subcategories')) {
        if (sql.includes('category_id')) {
          const [userId, categoryId] = params as [string, string];
          for (let i = subcategories.length - 1; i >= 0; i--) {
            if (
              subcategories[i].user_id === userId &&
              subcategories[i].category_id === categoryId
            ) {
              subcategories.splice(i, 1);
            }
          }
        } else {
          const [userId, id] = params as [string, string];
          const idx = subcategories.findIndex(
            (s) => s.user_id === userId && s.id === id,
          );
          if (idx >= 0) subcategories.splice(idx, 1);
        }
        return { changes: 1, lastInsertRowId: 0 };
      }

      if (sql.startsWith('DELETE FROM categories')) {
        const [userId, id] = params as [string, string];
        const idx = categories.findIndex(
          (c) => c.user_id === userId && c.id === id,
        );
        if (idx >= 0) categories.splice(idx, 1);
        return { changes: 1, lastInsertRowId: 0 };
      }

      if (sql.startsWith('DELETE FROM payment_modes')) {
        const [userId, id] = params as [string, string];
        const idx = modes.findIndex((m) => m.user_id === userId && m.id === id);
        if (idx >= 0) modes.splice(idx, 1);
        return { changes: 1, lastInsertRowId: 0 };
      }

      if (sql.startsWith('DELETE FROM tags')) {
        const [userId, id] = params as [string, string];
        const idx = tags.findIndex((t) => t.user_id === userId && t.id === id);
        if (idx >= 0) tags.splice(idx, 1);
        return { changes: 1, lastInsertRowId: 0 };
      }

      if (sql.startsWith('DELETE FROM payees')) {
        const [userId, id] = params as [string, string];
        const idx = payees.findIndex(
          (p) => p.user_id === userId && p.id === id,
        );
        if (idx >= 0) payees.splice(idx, 1);
        return { changes: 1, lastInsertRowId: 0 };
      }

      if (sql.startsWith('DELETE FROM transaction_tags')) {
        return { changes: 0, lastInsertRowId: 0 };
      }

      if (sql.includes('SET sort_order = CASE')) {
        // parse CASE WHEN ? THEN ? pairs
        const table = sql.match(/UPDATE (\w+)/)?.[1];
        // params: pairs of (id, sortOrder) then userId then ids
        // length = 2*count + 1 + count = 3*count + 1
        const count = (params.length - 1) / 3;
        const assignments: { id: string; sortOrder: number }[] = [];
        for (let i = 0; i < count; i++) {
          assignments.push({
            id: params[i * 2] as string,
            sortOrder: params[i * 2 + 1] as number,
          });
        }
        const list =
          table === 'categories'
            ? categories
            : table === 'subcategories'
              ? subcategories
              : table === 'payment_modes'
                ? modes
                : table === 'tags'
                  ? tags
                  : table === 'payees'
                    ? payees
                    : null;
        if (list) {
          for (const a of assignments) {
            const row = (list as { id: string; sort_order: number }[]).find(
              (r) => r.id === a.id,
            );
            if (row) row.sort_order = a.sortOrder;
          }
        }
        return { changes: count, lastInsertRowId: 0 };
      }

      return { changes: 0, lastInsertRowId: 0 };
    },
  };

  return {
    db: db as unknown as AppDatabase,
    categories,
    subcategories,
    modes,
    tags,
    payees,
    transactions,
    seedOthers(userId: string) {
      for (const kind of ['expense', 'income'] as const) {
        categories.push({
          id: `others-${kind}`,
          user_id: userId,
          name: 'Others',
          kind,
          account_id: null,
          is_system: 1,
          is_investment: 0,
          icon: '\u{1F162}',
          sort_order: 0,
          created_at: 't',
          updated_at: 't',
        });
      }
    },
  };
}

describe('masters storage (ticket 04)', () => {
  const userId = 'user-1';

  it('lists payment modes in sort_order and A→Z rewrites dense order', async () => {
    const { db } = createMemoryDb();
    await createPaymentMode(db, userId, { name: 'Cash', icon: null });
    await createPaymentMode(db, userId, { name: 'UPI', icon: null });
    await createPaymentMode(db, userId, { name: 'Card', icon: null });

    let list = await listPaymentModes(db, userId);
    expect(list.map((m) => m.name)).toEqual(['Cash', 'UPI', 'Card']);

    list = await sortPaymentModesAlphabetically(db, userId, 'asc');
    expect(list.map((m) => m.name)).toEqual(['Card', 'Cash', 'UPI']);
    expect(list.map((m) => m.sortOrder)).toEqual([0, 1, 2]);
  });

  it('drag reorder persists sort_order', async () => {
    const { db } = createMemoryDb();
    const a = await createPaymentMode(db, userId, { name: 'A' });
    const b = await createPaymentMode(db, userId, { name: 'B' });
    const c = await createPaymentMode(db, userId, { name: 'C' });

    await reorderPaymentModes(db, userId, [c.id, a.id, b.id]);
    const list = await listPaymentModes(db, userId);
    expect(list.map((m) => m.name)).toEqual(['C', 'A', 'B']);
    expect(list.map((m) => m.sortOrder)).toEqual([0, 1, 2]);
  });

  it('cannot delete system Others; user category delete reassigns txs', async () => {
    const mem = createMemoryDb();
    const { db, transactions } = mem;
    mem.seedOthers(userId);

    const food = await createCategory(db, userId, {
      name: 'Food',
      kind: 'expense',
      icon: null,
    });
    transactions.push({
      user_id: userId,
      category_id: food.id,
      subcategory_id: null,
      payment_mode_id: null,
    });

    const others = await getOthersCategory(db, userId, 'expense');
    expect(others).not.toBeNull();
    await expect(deleteCategory(db, userId, others!.id)).rejects.toThrow(
      /cannot be deleted/i,
    );

    await deleteCategory(db, userId, food.id);
    expect(transactions[0].category_id).toBe(others!.id);
    const remaining = await listCategories(db, userId, { kind: 'expense' });
    expect(remaining.find((c) => c.name === 'Food')).toBeUndefined();
  });

  it('blocks subcategories under Others; allows under user category', async () => {
    const mem = createMemoryDb();
    const { db } = mem;
    mem.seedOthers(userId);
    const others = await getOthersCategory(db, userId, 'expense');
    await expect(
      createSubcategory(db, userId, others!.id, { name: 'Misc' }),
    ).rejects.toThrow(/subcategor/i);

    const food = await createCategory(db, userId, {
      name: 'Food',
      kind: 'expense',
    });
    const sub = await createSubcategory(db, userId, food.id, {
      name: 'Groceries',
    });
    expect(sub.categoryId).toBe(food.id);

    const list = await listSubcategories(db, userId, food.id);
    expect(list).toHaveLength(1);
  });

  it('subcategory delete nulls subcategory on txs', async () => {
    const mem = createMemoryDb();
    const { db, transactions } = mem;
    mem.seedOthers(userId);
    const food = await createCategory(db, userId, {
      name: 'Food',
      kind: 'expense',
    });
    const sub = await createSubcategory(db, userId, food.id, {
      name: 'Dining',
    });
    transactions.push({
      user_id: userId,
      category_id: food.id,
      subcategory_id: sub.id,
      payment_mode_id: null,
    });

    await deleteSubcategory(db, userId, sub.id);
    expect(transactions[0].subcategory_id).toBeNull();
    expect(await listSubcategories(db, userId, food.id)).toHaveLength(0);
  });

  it('countSubcategoriesByCategory batches per-parent counts', async () => {
    const mem = createMemoryDb();
    const { db } = mem;
    mem.seedOthers(userId);
    const food = await createCategory(db, userId, {
      name: 'Food',
      kind: 'expense',
    });
    const travel = await createCategory(db, userId, {
      name: 'Travel',
      kind: 'expense',
    });
    await createSubcategory(db, userId, food.id, { name: 'Groceries' });
    await createSubcategory(db, userId, food.id, { name: 'Dining' });
    await createSubcategory(db, userId, travel.id, { name: 'Flights' });

    const counts = await countSubcategoriesByCategory(db, userId);
    expect(counts.get(food.id)).toBe(2);
    expect(counts.get(travel.id)).toBe(1);
    expect(counts.has(food.id)).toBe(true);
    expect(counts.size).toBe(2);
  });

  it('payment mode delete clears links on txs', async () => {
    const mem = createMemoryDb();
    const { db, transactions } = mem;
    const mode = await createPaymentMode(db, userId, { name: 'UPI' });
    transactions.push({
      user_id: userId,
      category_id: null,
      subcategory_id: null,
      payment_mode_id: mode.id,
    });
    await deletePaymentMode(db, userId, mode.id);
    expect(transactions[0].payment_mode_id).toBeNull();
    expect(await listPaymentModes(db, userId)).toHaveLength(0);
  });

  it('category A→Z is per kind when listing all', async () => {
    const mem = createMemoryDb();
    const { db } = mem;
    mem.seedOthers(userId);
    await createCategory(db, userId, { name: 'Zebra', kind: 'expense' });
    await createCategory(db, userId, { name: 'Apple', kind: 'expense' });
    await createCategory(db, userId, { name: 'Yield', kind: 'income' });
    await createCategory(db, userId, { name: 'Bonus', kind: 'income' });

    await sortCategoriesAlphabetically(db, userId, 'asc');
    const expense = await listCategories(db, userId, { kind: 'expense' });
    const income = await listCategories(db, userId, { kind: 'income' });
    expect(expense.map((c) => c.name)).toEqual(['Apple', 'Others', 'Zebra']);
    expect(expense.map((c) => c.sortOrder)).toEqual([0, 1, 2]);
    expect(income.map((c) => c.name)).toEqual(['Bonus', 'Others', 'Yield']);
  });

  it('creates tags with append sort_order and rejects export-delimiter characters', async () => {
    const { db } = createMemoryDb();
    await expect(createTag(db, userId, { name: 'A,B' })).rejects.toThrow(
      /comma or semicolon/i,
    );
    await expect(createTag(db, userId, { name: 'A;B' })).rejects.toThrow(
      /comma or semicolon/i,
    );
    await createTag(db, userId, { name: 'Home' });
    await createTag(db, userId, { name: 'Work' });
    const list = await listTags(db, userId);
    expect(list.map((t) => t.name)).toEqual(['Home', 'Work']);
    expect(list.map((t) => t.sortOrder)).toEqual([0, 1]);
    await deleteTag(db, userId, list[0].id);
    expect(await listTags(db, userId)).toHaveLength(1);
  });

  it('strips leading hashes before empty/length tag validation', async () => {
    const { db } = createMemoryDb();
    await expect(createTag(db, userId, { name: '#' })).rejects.toThrow(
      /required/i,
    );
    await expect(createTag(db, userId, { name: ' # ' })).rejects.toThrow(
      /required/i,
    );
    await expect(
      createTag(db, userId, { name: `#${'x'.repeat(41)}` }),
    ).rejects.toThrow(/too long/i);
    const tag = await createTag(db, userId, { name: `#${'x'.repeat(40)}` });
    expect(tag.name).toBe('x'.repeat(40));
    const updated = await updateTag(db, userId, tag.id, { name: '##Fresh' });
    expect(updated.name).toBe('Fresh');
  });

  it('sorts subcategories within parent only', async () => {
    const mem = createMemoryDb();
    const { db } = mem;
    mem.seedOthers(userId);
    const food = await createCategory(db, userId, {
      name: 'Food',
      kind: 'expense',
    });
    await createSubcategory(db, userId, food.id, { name: 'Zebra' });
    await createSubcategory(db, userId, food.id, { name: 'Apple' });
    const sorted = await sortSubcategoriesAlphabetically(
      db,
      userId,
      food.id,
      'asc',
    );
    expect(sorted.map((s) => s.name)).toEqual(['Apple', 'Zebra']);
    expect(sorted.map((s) => s.sortOrder)).toEqual([0, 1]);
  });

  it('shared simple-master path: tags reorder + A→Z + unique name', async () => {
    const { db } = createMemoryDb();
    const a = await createTag(db, userId, { name: 'Work' });
    const b = await createTag(db, userId, { name: 'Home' });
    await reorderTags(db, userId, [b.id, a.id]);
    let list = await listTags(db, userId);
    expect(list.map((t) => t.name)).toEqual(['Home', 'Work']);

    list = await sortTagsAlphabetically(db, userId, 'asc');
    expect(list.map((t) => t.name)).toEqual(['Home', 'Work']);
    expect(list.map((t) => t.sortOrder)).toEqual([0, 1]);

    await expect(createTag(db, userId, { name: 'Home' })).rejects.toThrow(
      /already exists/i,
    );
    await updateTag(db, userId, a.id, { name: 'Office' });
    expect((await listTags(db, userId)).find((t) => t.id === a.id)?.name).toBe(
      'Office',
    );
  });

  it('shared simple-master path: payees icon normalize at write', async () => {
    const { db } = createMemoryDb();
    const multi = await createPayee(db, userId, {
      name: 'Shop',
      icon: '🍔🍕',
    });
    expect(multi.icon).toBe('🍔');

    const legacy = await createPayee(db, userId, {
      name: 'Bank',
      icon: 'card-outline',
    });
    expect(legacy.icon).toBe('💳');

    const empty = await createPayee(db, userId, {
      name: 'Cash shop',
      icon: '  ',
    });
    expect(empty.icon).toBeNull();

    await updatePayee(db, userId, multi.id, {
      name: 'Shop',
      icon: 'restaurant-outline',
    });
    const updated = (await listPayees(db, userId)).find((p) => p.id === multi.id);
    expect(updated?.icon).toBe('🍔');

    await sortPayeesAlphabetically(db, userId, 'asc');
    await reorderPayees(db, userId, [
      legacy.id,
      multi.id,
      empty.id,
    ]);
    const ordered = await listPayees(db, userId);
    expect(ordered.map((p) => p.id)).toEqual([legacy.id, multi.id, empty.id]);
  });

  it('payment mode create/update normalizes multi-emoji and legacy keys', async () => {
    const { db } = createMemoryDb();
    const mode = await createPaymentMode(db, userId, {
      name: 'UPI',
      icon: '📱💳',
    });
    expect(mode.icon).toBe('📱');

    await updatePaymentMode(db, userId, mode.id, {
      name: 'UPI',
      icon: 'phone-portrait-outline',
    });
    const listed = await listPaymentModes(db, userId);
    expect(listed[0].icon).toBe('📱');
  });

  it('investment flag: expense round-trip; income force-off; K2 blocks kind flip', async () => {
    const mem = createMemoryDb();
    const { db } = mem;
    mem.seedOthers(userId);

    const sip = await createCategory(db, userId, {
      name: 'SIP',
      kind: 'expense',
      isInvestment: true,
    });
    expect(sip.isInvestment).toBe(true);
    expect((await listCategories(db, userId, { kind: 'expense' })).find(
      (c) => c.id === sip.id,
    )?.isInvestment).toBe(true);

    const salary = await createCategory(db, userId, {
      name: 'Salary',
      kind: 'income',
      isInvestment: true,
    });
    expect(salary.isInvestment).toBe(false);

    await expect(
      updateCategory(db, userId, sip.id, {
        kind: 'income',
        isInvestment: true,
      }),
    ).rejects.toThrow(/Investment|Income|expense/i);

    const off = await updateCategory(db, userId, sip.id, {
      isInvestment: false,
    });
    expect(off.isInvestment).toBe(false);

    // Default off when omitted
    const travel = await createCategory(db, userId, {
      name: 'Travel',
      kind: 'expense',
    });
    expect(travel.isInvestment).toBe(false);

    // Toggle on after create (F1 foundation — flag is live property)
    const on = await updateCategory(db, userId, travel.id, {
      isInvestment: true,
    });
    expect(on.isInvestment).toBe(true);
  });
});

function stubLedger(accountId: string): AccountLedger {
  return {
    account: {
      id: accountId,
      userId: 'user-1',
      name: 'Test',
      type: 'Bank',
      isCreditCard: false,
      openingBalanceMinor: 0,
      openingAsOfDate: '2020-01-01',
      creditLimitMinor: null,
      billingCycleDay: null,
      paymentDueDay: null,
      minimumBalanceMinor: null,
      colorHex: null,
      icon: null,
      sortOrder: 0,
      rewardPointValuePaise: 100,
      isArchived: false,
      createdAt: '',
      updatedAt: '',
    },
    lines: [],
    currentBalanceMinor: 100,
    openingBalanceMinor: 0,
  };
}

function homePaint(balance: number) {
  return {
    accounts: [],
    accountTypes: [],
    groupAccountsByType: false,
    balancesById: new Map([['a1', balance]]),
    periodStatLines: [],
    lastTxnById: new Map(),
    lastTxnReconciledById: new Map(),
    currencySymbol: '₹',
    dateDisplayFormat: 'DD-MM-YYYY' as const,
    amountDisplayFormat: 'indian' as const,
    fyStartMonth: 4,
    period: { mode: 'month' as const, anchorIso: '2026-08-01' },
  };
}

function seedCategoryPaints(userId: string, epoch?: number) {
  writeHomeMoneyPaintCache(userId, homePaint(1), epoch);
  writeAccountLedgerMemoryCache(
    userId,
    'a1',
    {
      ledger: stubLedger('a1'),
      currencySymbol: '₹',
      dateDisplayFormat: 'DD-MM-YYYY',
      amountDisplayFormat: 'indian',
      fyStartMonth: 4,
    },
    epoch,
  );
  writeCardsHubPaintCache(
    userId,
    {
      active: [],
      archived: [],
      currencySymbol: '₹',
      dateDisplayFormat: 'DD-MM-YYYY',
      amountDisplayFormat: 'indian',
      todayIso: '2026-08-04',
    },
    epoch,
  );
  writeGlobalRecentPaintCache(
    userId,
    {
      rows: [],
      limit: 20,
      hasMore: false,
      currencySymbol: '₹',
      dateDisplayFormat: 'DD-MM-YYYY',
      amountDisplayFormat: 'indian',
    },
    epoch,
  );
}

function expectCategoryPaintsCleared(userId: string, epochBefore: number) {
  expect(getPaintEpoch()).toBe(epochBefore + 1);
  expect(readHomeMoneyPaintCache(userId)).toBeNull();
  expect(readAccountLedgerMemoryCache(userId, 'a1')).toBeNull();
  expect(readCardsHubPaintCache(userId)).toBeNull();
  expect(readGlobalRecentPaintCache(userId)).toBeNull();
  expect(readHomeMoneyPaintCache('other')).not.toBeNull();
  expect(readCardsHubPaintCache('other')).not.toBeNull();
  expect(readGlobalRecentPaintCache('other')).not.toBeNull();
}

describe('category investment flag paint', () => {
  const userId = 'user-1';

  beforeEach(() => {
    resetAccountBooksInvalidationListenersForTests();
    clearAllPaints();
    resetPaintEpochForTests();
  });

  afterAll(() => {
    resetAccountBooksInvalidationListenersForTests();
    clearAllPaints();
    resetPaintEpochForTests();
  });

  it('flag on bumps the epoch, clears the four paints, and rejects a pre-bump snapshot', async () => {
    const { db } = createMemoryDb();
    seedCategoryPaints(userId);
    seedCategoryPaints('other');
    const epoch = getPaintEpoch();
    const seen: string[] = [];
    const unsubscribe = subscribeAccountBooksInvalidation((id) => {
      seen.push(id);
    });

    const sip = await createCategory(db, userId, {
      name: 'SIP',
      kind: 'expense',
      isInvestment: true,
    });

    expect(sip.isInvestment).toBe(true);
    expectCategoryPaintsCleared(userId, epoch);
    expect(seen).toEqual([]);
    expect(writeHomeMoneyPaintCache(userId, homePaint(999), epoch)).toBe(false);
    expect(readHomeMoneyPaintCache(userId)).toBeNull();
    expect(
      writeAccountLedgerMemoryCache(
        userId,
        'a1',
        {
          ledger: stubLedger('a1'),
          currencySymbol: '₹',
          dateDisplayFormat: 'DD-MM-YYYY',
          amountDisplayFormat: 'indian',
          fyStartMonth: 4,
        },
        epoch,
      ),
    ).toBe(false);
    expect(readAccountLedgerMemoryCache(userId, 'a1')).toBeNull();
    expect(
      writeCardsHubPaintCache(
        userId,
        {
          active: [],
          archived: [],
          currencySymbol: '₹',
          dateDisplayFormat: 'DD-MM-YYYY',
          amountDisplayFormat: 'indian',
          todayIso: '2026-08-04',
        },
        epoch,
      ),
    ).toBe(false);
    expect(readCardsHubPaintCache(userId)).toBeNull();
    expect(
      writeGlobalRecentPaintCache(
        userId,
        {
          rows: [],
          limit: 20,
          hasMore: true,
          currencySymbol: '₹',
          dateDisplayFormat: 'DD-MM-YYYY',
          amountDisplayFormat: 'indian',
        },
        epoch,
      ),
    ).toBe(false);
    expect(readGlobalRecentPaintCache(userId)).toBeNull();
    unsubscribe();
  });

  it('flag off bumps the epoch and clears the four paints', async () => {
    const { db } = createMemoryDb();
    const sip = await createCategory(db, userId, {
      name: 'SIP',
      kind: 'expense',
      isInvestment: true,
    });
    seedCategoryPaints(userId);
    seedCategoryPaints('other');
    const epoch = getPaintEpoch();

    const off = await updateCategory(db, userId, sip.id, { isInvestment: false });

    expect(off.isInvestment).toBe(false);
    expectCategoryPaintsCleared(userId, epoch);
  });

  it('delete of an investment category bumps the epoch and clears the four paints', async () => {
    const mem = createMemoryDb();
    mem.seedOthers(userId);
    const sip = await createCategory(mem.db, userId, {
      name: 'SIP',
      kind: 'expense',
      isInvestment: true,
    });
    seedCategoryPaints(userId);
    seedCategoryPaints('other');
    const epoch = getPaintEpoch();

    await deleteCategory(mem.db, userId, sip.id);

    expectCategoryPaintsCleared(userId, epoch);
  });

  it('does not clear paints when the investment flag does not change', async () => {
    const mem = createMemoryDb();
    mem.seedOthers(userId);
    seedCategoryPaints(userId);
    const epoch = getPaintEpoch();

    const travel = await createCategory(mem.db, userId, {
      name: 'Travel',
      kind: 'expense',
    });
    const salary = await createCategory(mem.db, userId, {
      name: 'Salary',
      kind: 'income',
      isInvestment: true,
    });
    expect(salary.isInvestment).toBe(false);
    await updateCategory(mem.db, userId, travel.id, { name: 'Trips' });
    await deleteCategory(mem.db, userId, travel.id);

    expect(getPaintEpoch()).toBe(epoch);
    expect(readHomeMoneyPaintCache(userId)).not.toBeNull();
    expect(readAccountLedgerMemoryCache(userId, 'a1')).not.toBeNull();
    expect(readCardsHubPaintCache(userId)).not.toBeNull();
    expect(readGlobalRecentPaintCache(userId)).not.toBeNull();

    const sip = await createCategory(mem.db, userId, {
      name: 'SIP',
      kind: 'expense',
      isInvestment: true,
    });
    seedCategoryPaints(userId);
    const afterSeed = getPaintEpoch();
    await updateCategory(mem.db, userId, sip.id, { name: 'Mutual fund' });
    expect(getPaintEpoch()).toBe(afterSeed);
    expect(readHomeMoneyPaintCache(userId)).not.toBeNull();
    expect(readCardsHubPaintCache(userId)).not.toBeNull();
  });
});
