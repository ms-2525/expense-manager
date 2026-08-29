import { ZodError } from 'zod';

import { BudgetConstraintError } from '../domain/assertWrite';
import {
  budgetWriteSchema,
  createBudget,
  deleteBudget,
  deleteBudgetsForCategory,
  listBudgets,
  updateBudget,
  type BudgetRow,
} from '../storage/store';
import type { AppDatabase } from '@/storage/local/dbWrite';

jest.mock('@/storage/local/dbWrite', () => ({
  runDbWrite: async <T>(task: () => Promise<T>) => task(),
  withDbTransaction: async (_db: unknown, task: () => Promise<void>) => {
    await task();
  },
}));

let mockIdSeq = 0;
jest.mock('@/storage/local/ids', () => ({
  newId: () => {
    mockIdSeq += 1;
    return `bud-${mockIdSeq}`;
  },
  nowIso: () => '2026-08-20T00:00:00.000Z',
}));

type Row = Record<string, unknown>;

function createMemoryDb() {
  const rows: Row[] = [];
  const db = {
    async getAllAsync<T>(_sql: string, ...params: unknown[]): Promise<T[]> {
      const userId = params[0];
      return rows.filter((r) => r.user_id === userId) as T[];
    },
    async getFirstAsync<T>(sql: string, ...params: unknown[]): Promise<T | null> {
      if (sql.includes('COUNT(*)')) {
        const userId = params[0];
        const categoryId = sql.includes('category_id') ? params[1] : undefined;
        const c = rows.filter(
          (r) =>
            r.user_id === userId &&
            (categoryId == null || r.category_id === categoryId),
        ).length;
        return { c } as T;
      }
      const [userId, id] = params;
      return (
        (rows.find((r) => r.user_id === userId && r.id === id) as T) ?? null
      );
    },
    async runAsync(sql: string, ...params: unknown[]) {
      if (sql.startsWith('INSERT')) {
        rows.push({
          id: params[0],
          user_id: params[1],
          category_id: params[2],
          subcategory_id: params[3],
          parent_budget_id: params[4],
          grain: params[5],
          amount_minor: params[6],
          start_iso: params[7],
          end_iso: params[8],
          created_at: params[9],
          updated_at: params[10],
        });
        return;
      }
      if (sql.includes('parent_budget_id = ?') && sql.startsWith('DELETE')) {
        const [userId, parentId] = params;
        for (let i = rows.length - 1; i >= 0; i -= 1) {
          if (rows[i]!.user_id === userId && rows[i]!.parent_budget_id === parentId) {
            rows.splice(i, 1);
          }
        }
        return;
      }
      if (sql.includes('AND id = ?') && sql.startsWith('DELETE')) {
        const [userId, id] = params;
        const idx = rows.findIndex((r) => r.user_id === userId && r.id === id);
        if (idx >= 0) rows.splice(idx, 1);
        return;
      }
      if (sql.includes('AND category_id = ?') && sql.startsWith('DELETE')) {
        const [userId, categoryId] = params;
        for (let i = rows.length - 1; i >= 0; i -= 1) {
          if (rows[i]!.user_id === userId && rows[i]!.category_id === categoryId) {
            rows.splice(i, 1);
          }
        }
        return;
      }
      if (sql.startsWith('UPDATE') && sql.includes('SET start_iso = ?') && sql.includes('AND id = ?') && !sql.includes('category_id')) {
        const [startIso, endIso, updatedAt, userId, childId] = params;
        const row = rows.find((r) => r.user_id === userId && r.id === childId);
        if (row) {
          row.start_iso = startIso;
          row.end_iso = endIso;
          row.updated_at = updatedAt;
        }
        return;
      }
      if (sql.startsWith('UPDATE')) {
        const [
          categoryId,
          subcategoryId,
          parentBudgetId,
          grain,
          amountMinor,
          startIso,
          endIso,
          updatedAt,
          userId,
          id,
        ] = params;
        const row = rows.find((r) => r.user_id === userId && r.id === id);
        if (!row) return;
        Object.assign(row, {
          category_id: categoryId,
          subcategory_id: subcategoryId,
          parent_budget_id: parentBudgetId,
          grain,
          amount_minor: amountMinor,
          start_iso: startIso,
          end_iso: endIso,
          updated_at: updatedAt,
        });
      }
    },
  };
  return { db: db as unknown as AppDatabase, rows };
}

const baseInput = {
  categoryId: 'cat-groc',
  subcategoryId: null,
  parentBudgetId: null,
  grain: 'month' as const,
  amountMinor: 1_500_000,
  startIso: '2026-04-01',
  endIso: null as string | null,
};

describe('budget storage CRUD', () => {
  beforeEach(() => {
    mockIdSeq = 0;
  });

  it('rejects a zero amount with a plain amount notice', () => {
    try {
      budgetWriteSchema.parse({ ...baseInput, amountMinor: 0 });
      throw new Error('expected ZodError');
    } catch (e) {
      expect(e).toBeInstanceOf(ZodError);
      expect((e as ZodError).issues[0]?.message).toMatch(/greater than zero/i);
    }
  });

  it('rejects a blank category with a plain pick message', () => {
    try {
      budgetWriteSchema.parse({ ...baseInput, categoryId: '' });
      throw new Error('expected ZodError');
    } catch (e) {
      expect(e).toBeInstanceOf(ZodError);
      expect((e as ZodError).issues[0]?.message).toMatch(/Pick a category/i);
      expect((e as ZodError).issues[0]?.message).not.toMatch(/Too small/i);
    }
  });

  it('persists integer paise and rejects overlap / open-ended', async () => {
    const { db } = createMemoryDb();
    const created = await createBudget(db, 'u1', baseInput);
    expect(created.amountMinor).toBe(1_500_000);
    expect(created.endIso).toBeNull();

    await expect(
      createBudget(db, 'u1', {
        ...baseInput,
        startIso: '2026-07-01',
        endIso: '2026-12-31',
      }),
    ).rejects.toBeInstanceOf(BudgetConstraintError);

    const listed = await listBudgets(db, 'u1');
    expect(listed).toHaveLength(1);
    expect(listed[0]!.endIso).toBeNull();
  });

  it('parent delete removes child rows; sibling year remains', async () => {
    const { db, rows } = createMemoryDb();
    const month = await createBudget(db, 'u1', baseInput);
    await createBudget(db, 'u1', {
      ...baseInput,
      grain: 'year',
      startIso: '2026-04-01',
      endIso: '2027-03-31',
    });
    await createBudget(db, 'u1', {
      ...baseInput,
      subcategoryId: 'sub-fruit',
      parentBudgetId: month.id,
      amountMinor: 200_000,
    });
    await deleteBudget(db, 'u1', month.id);
    const left = await listBudgets(db, 'u1');
    expect(left).toHaveLength(1);
    expect(left[0]!.grain).toBe('year');
    expect(rows.filter((r) => r.parent_budget_id === month.id)).toHaveLength(0);
  });

  it('category delete helper removes all rows for that category', async () => {
    const { db } = createMemoryDb();
    await createBudget(db, 'u1', baseInput);
    await createBudget(db, 'u1', {
      ...baseInput,
      categoryId: 'cat-other',
      grain: 'week',
    });
    await deleteBudgetsForCategory(db, 'u1', 'cat-groc');
    const left = await listBudgets(db, 'u1');
    expect(left).toHaveLength(1);
    expect(left[0]!.categoryId).toBe('cat-other');
  });

  it('parent date edit follows slices that still match the parent', async () => {
    const { db } = createMemoryDb();
    const parent = await createBudget(db, 'u1', {
      ...baseInput,
      endIso: '2027-03-31',
    });
    await createBudget(db, 'u1', {
      ...baseInput,
      subcategoryId: 'sub-fruit',
      parentBudgetId: parent.id,
      amountMinor: 200_000,
      endIso: '2027-03-31',
    });
    await updateBudget(db, 'u1', parent.id, {
      ...baseInput,
      endIso: '2026-12-31',
    });
    const listed = await listBudgets(db, 'u1');
    const child = listed.find((r: BudgetRow) => r.parentBudgetId === parent.id);
    expect(child?.endIso).toBe('2026-12-31');
  });

  it('keeps a tighter slice when the parent window grows', async () => {
    const { db } = createMemoryDb();
    const parent = await createBudget(db, 'u1', {
      ...baseInput,
      startIso: '2026-04-01',
      endIso: '2027-03-31',
    });
    await createBudget(db, 'u1', {
      ...baseInput,
      subcategoryId: 'sub-fruit',
      parentBudgetId: parent.id,
      amountMinor: 200_000,
      startIso: '2026-07-01',
      endIso: '2026-09-30',
    });
    await updateBudget(db, 'u1', parent.id, {
      ...baseInput,
      startIso: '2026-04-01',
      endIso: '2028-03-31',
    });
    const listed = await listBudgets(db, 'u1');
    const child = listed.find((r: BudgetRow) => r.parentBudgetId === parent.id);
    expect(child?.startIso).toBe('2026-07-01');
    expect(child?.endIso).toBe('2026-09-30');
  });
});
