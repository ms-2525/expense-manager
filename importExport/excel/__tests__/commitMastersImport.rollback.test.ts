/**
 * commitMastersImport uses the real runDbWrite + withDbTransaction
 * (BEGIN IMMEDIATE / COMMIT / ROLLBACK) over an in-memory row store.
 */

import { commitMastersImport } from '../commitMastersImport';
import type { MasterCreateCandidate } from '../validateMastersImport';
import type { AppDatabase } from '@/storage/local';
import { clearAllPaints } from '@/storage/local';

jest.mock('@/features/smsPayeeAliases/storage/store', () => ({
  replacePayeeAliases: jest.fn(async () => []),
}));

jest.mock('@/storage/local', () => {
  const dbWrite = jest.requireActual('@/storage/local/dbWrite') as {
    runDbWrite: <T>(task: () => Promise<T>) => Promise<T>;
    withDbTransaction: (
      db: unknown,
      task: () => Promise<void>,
    ) => Promise<void>;
  };
  return {
    runDbWrite: dbWrite.runDbWrite,
    withDbTransaction: dbWrite.withDbTransaction,
    clearAllPaints: jest.fn(),
    createCategory: jest.fn(
      async (
        db: AppDatabase,
        userId: string,
        input: { name: string; kind: string },
      ) => {
        const id = `cat-${input.name}`;
        await db.runAsync(
          'INSERT INTO categories (id, user_id, name, kind, account_id) VALUES (?, ?, ?, ?, ?)',
          id,
          userId,
          input.name,
          input.kind,
          null,
        );
        return { id, name: input.name, kind: input.kind, accountId: null };
      },
    ),
    createSubcategory: jest.fn(
      async (
        db: AppDatabase,
        userId: string,
        parentId: string,
        input: { name: string },
      ) => {
        await db.runAsync(
          'INSERT INTO subcategories (id, user_id, category_id, name) VALUES (?, ?, ?, ?)',
          `sub-${input.name}`,
          userId,
          parentId,
          input.name,
        );
        return { id: `sub-${input.name}`, name: input.name };
      },
    ),
    createPaymentMode: jest.fn(),
    createPayee: jest.fn(),
    createTag: jest.fn(),
    createCashbackRate: jest.fn(),
    listCategories: jest.fn(async (db: AppDatabase, userId: string) => {
      const rows = await db.getAllAsync<{
        id: string;
        name: string;
        kind: string;
        account_id: string | null;
      }>('SELECT * FROM categories WHERE user_id = ?', userId);
      return rows.map((r) => ({
        id: r.id,
        name: r.name,
        kind: r.kind,
        accountId: r.account_id,
      }));
    }),
  };
});

type Row = Record<string, unknown>;

function cloneStore(store: Record<string, Row[]>): Record<string, Row[]> {
  return Object.fromEntries(
    Object.entries(store).map(([k, v]) => [k, v.map((r) => ({ ...r }))]),
  );
}

function createTxnStore(seed: Record<string, Row[]>) {
  const store: Record<string, Row[]> = cloneStore(seed);
  let snapshot: Record<string, Row[]> | null = null;
  let inTxn = false;

  const db = {
    isInTransactionSync: () => inTxn,
    execAsync: jest.fn(async (sql: string) => {
      if (sql === 'BEGIN IMMEDIATE') {
        snapshot = cloneStore(store);
        inTxn = true;
      }
      if (sql === 'COMMIT') {
        snapshot = null;
        inTxn = false;
      }
      if (sql === 'ROLLBACK') {
        if (snapshot) {
          for (const key of Object.keys(store)) delete store[key];
          Object.assign(store, snapshot);
        }
        snapshot = null;
        inTxn = false;
      }
    }),
    getAllAsync: jest.fn(async (sql: string, ...params: unknown[]) => {
      const m = sql.match(/FROM\s+(\w+)/i);
      if (!m) return [];
      const rows = store[m[1]!] ?? [];
      if (sql.includes('WHERE user_id = ?')) {
        return rows.filter((r) => r.user_id === params[0]);
      }
      return rows;
    }),
    runAsync: jest.fn(async (sql: string, ...params: unknown[]) => {
      if (!sql.startsWith('INSERT INTO')) {
        return { changes: 0, lastInsertRowId: 0 };
      }
      const m = sql.match(/INSERT INTO (\w+) \(([^)]+)\)/);
      if (!m) return { changes: 0, lastInsertRowId: 0 };
      const table = m[1]!;
      const cols = m[2]!.split(',').map((s) => s.trim());
      const row: Row = {};
      cols.forEach((c, i) => {
        row[c] = params[i];
      });
      if (!store[table]) store[table] = [];
      store[table].push(row);
      return { changes: 1, lastInsertRowId: 0 };
    }),
  };

  return { db: db as unknown as AppDatabase, store };
}

const candidates: MasterCreateCandidate[] = [
  {
    kind: 'category',
    name: 'Food',
    categoryKind: 'expense',
    icon: null,
    isInvestment: false,
  },
  {
    kind: 'subcategory',
    name: 'Lunch',
    categoryKind: 'expense',
    categoryName: 'Food',
    icon: null,
  },
];

describe('commitMastersImport transaction', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('commits category + subcategory creates', async () => {
    const { db, store } = createTxnStore({ categories: [] });

    const result = await commitMastersImport(db, 'user-1', candidates);

    expect(result.created).toMatchObject({
      categories: 1,
      subcategories: 1,
    });
    expect(store.categories?.map((r) => r.name)).toEqual(['Food']);
    expect(store.subcategories?.map((r) => r.name)).toEqual(['Lunch']);
    expect(clearAllPaints).toHaveBeenCalled();
  });

  it('rolls back earlier category inserts when a later subcategory create throws', async () => {
    const { db, store } = createTxnStore({
      categories: [{ id: 'cat-others', user_id: 'user-1', name: 'Others' }],
    });
    const sub = jest.requireMock('@/storage/local').createSubcategory as jest.Mock;
    sub.mockRejectedValueOnce(new Error('injected fail'));

    await expect(
      commitMastersImport(db, 'user-1', candidates),
    ).rejects.toThrow('injected fail');

    expect(store.categories).toEqual([
      { id: 'cat-others', user_id: 'user-1', name: 'Others' },
    ]);
    expect(store.subcategories).toBeUndefined();
    expect(clearAllPaints).not.toHaveBeenCalled();
  });
});
