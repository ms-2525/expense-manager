/**
 * Subcategories storage (PRD §12.7, §27.7) — always parent-scoped.
 * Global scope only (ticket 04). Order is within parent category.
 */

import { z } from 'zod';

import {
  applyAlphabeticalSortOrders,
  nextSortOrder,
  type SortDirection,
} from '@/domain/listOrder';
import { assertCanAddSubcategory } from '@/domain/masters';

import { getCategory } from './categories';
import { runDbWrite, withDbTransaction, type AppDatabase } from './dbWrite';
import { buildDenseSortOrderUpdate } from './denseSortUpdate';
import { newId, nowIso } from './ids';
import { isUniqueConstraintError } from './sqliteErrors';

export type Subcategory = {
  id: string;
  userId: string;
  categoryId: string;
  name: string;
  accountId: string | null;
  sortOrder: number;
};

type DbRow = {
  id: string;
  user_id: string;
  category_id: string;
  name: string;
  account_id: string | null;
  sort_order: number;
};

function mapRow(row: DbRow): Subcategory {
  return {
    id: row.id,
    userId: row.user_id,
    categoryId: row.category_id,
    name: row.name,
    accountId: row.account_id,
    sortOrder: row.sort_order,
  };
}

export const subcategoryInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Name is required')
    .max(40, 'Name is too long'),
});

export type SubcategoryInput = z.infer<typeof subcategoryInputSchema>;

export async function listSubcategories(
  db: AppDatabase,
  userId: string,
  categoryId: string,
): Promise<Subcategory[]> {
  const rows = await db.getAllAsync<DbRow>(
    `SELECT id, user_id, category_id, name, account_id, sort_order
     FROM subcategories
     WHERE user_id = ? AND category_id = ? AND account_id IS NULL
     ORDER BY sort_order ASC, lower(name) ASC`,
    userId,
    categoryId,
  );
  return rows.map(mapRow);
}

export async function getSubcategory(
  db: AppDatabase,
  userId: string,
  id: string,
): Promise<Subcategory | null> {
  const row = await db.getFirstAsync<DbRow>(
    `SELECT id, user_id, category_id, name, account_id, sort_order
     FROM subcategories
     WHERE user_id = ? AND id = ?`,
    userId,
    id,
  );
  return row ? mapRow(row) : null;
}

export async function createSubcategory(
  db: AppDatabase,
  userId: string,
  categoryId: string,
  input: SubcategoryInput,
): Promise<Subcategory> {
  const parent = await getCategory(db, userId, categoryId);
  if (!parent) throw new Error('Category not found.');
  assertCanAddSubcategory(parent);

  const parsed = subcategoryInputSchema.parse(input);
  const siblings = await listSubcategories(db, userId, categoryId);
  const sortOrder = nextSortOrder(siblings.map((s) => s.sortOrder));
  const id = newId();
  const now = nowIso();

  try {
    await runDbWrite(async () => {
      await db.runAsync(
        `INSERT INTO subcategories (
          id, user_id, category_id, name, account_id, sort_order, created_at, updated_at
        ) VALUES (?, ?, ?, ?, NULL, ?, ?, ?)`,
        id,
        userId,
        categoryId,
        parsed.name,
        sortOrder,
        now,
        now,
      );
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new Error(
        'A subcategory with this name already exists under this category.',
      );
    }
    throw error;
  }

  const created = await getSubcategory(db, userId, id);
  if (!created) {
    throw new Error('Subcategory was not saved. Please try again.');
  }
  return created;
}

export async function updateSubcategory(
  db: AppDatabase,
  userId: string,
  id: string,
  input: SubcategoryInput,
): Promise<Subcategory> {
  const existing = await getSubcategory(db, userId, id);
  if (!existing) throw new Error('Subcategory not found.');

  const parsed = subcategoryInputSchema.parse(input);
  const now = nowIso();

  try {
    await runDbWrite(async () => {
      await db.runAsync(
        `UPDATE subcategories SET name = ?, updated_at = ?
         WHERE user_id = ? AND id = ?`,
        parsed.name,
        now,
        userId,
        id,
      );
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new Error(
        'A subcategory with this name already exists under this category.',
      );
    }
    throw error;
  }

  const updated = await getSubcategory(db, userId, id);
  if (!updated) {
    throw new Error('Subcategory was not updated. Please try again.');
  }
  return updated;
}

export async function countTransactionsUsingSubcategory(
  db: AppDatabase,
  userId: string,
  subcategoryId: string,
): Promise<number> {
  const row = await db.getFirstAsync<{ c: number }>(
    `SELECT COUNT(*) AS c FROM transactions
     WHERE user_id = ? AND subcategory_id = ?`,
    userId,
    subcategoryId,
  );
  return row?.c ?? 0;
}

/** Delete subcategory → null subcategory_id on txs / recurring. */
export async function deleteSubcategory(
  db: AppDatabase,
  userId: string,
  id: string,
): Promise<void> {
  const existing = await getSubcategory(db, userId, id);
  if (!existing) throw new Error('Subcategory not found.');

  const now = nowIso();
  await runDbWrite(async () => {
    await withDbTransaction(db, async () => {
      await db.runAsync(
        `UPDATE transactions SET subcategory_id = NULL, updated_at = ?
         WHERE user_id = ? AND subcategory_id = ?`,
        now,
        userId,
        id,
      );
      await db.runAsync(
        `UPDATE recurring_templates SET subcategory_id = NULL, updated_at = ?
         WHERE user_id = ? AND subcategory_id = ?`,
        now,
        userId,
        id,
      );
      await db.runAsync(
        `DELETE FROM subcategories WHERE user_id = ? AND id = ?`,
        userId,
        id,
      );
    });
  });
}

export async function reorderSubcategories(
  db: AppDatabase,
  userId: string,
  orderedIds: string[],
): Promise<void> {
  if (orderedIds.length === 0) return;
  const update = buildDenseSortOrderUpdate(
    'subcategories',
    'id',
    orderedIds,
    userId,
  );
  if (!update) return;
  await runDbWrite(async () => {
    await db.runAsync(update.sql, ...update.params);
  });
}

export async function sortSubcategoriesAlphabetically(
  db: AppDatabase,
  userId: string,
  categoryId: string,
  direction: SortDirection,
): Promise<Subcategory[]> {
  const rows = await listSubcategories(db, userId, categoryId);
  const orderedIds = applyAlphabeticalSortOrders(
    rows,
    (s) => s.id,
    (s) => s.name,
    direction,
  ).map((a) => a.id);
  await reorderSubcategories(db, userId, orderedIds);
  return listSubcategories(db, userId, categoryId);
}
