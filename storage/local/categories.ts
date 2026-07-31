/**
 * Categories storage (PRD §12.7, §27.6) — Global scope only (ticket 04).
 * System Others (income + expense): reorderable, not editable/deletable.
 */

import { z } from 'zod';

import {
  applyAlphabeticalSortOrders,
  nextSortOrder,
  type SortDirection,
} from '@/domain/listOrder';
import {
  assertCanDeleteCategory,
  assertCanEditCategory,
  type CategoryKind,
  SYSTEM_CATEGORY_NAME,
} from '@/domain/masters';

import { runDbWrite, withDbTransaction, type AppDatabase } from './dbWrite';
import { buildDenseSortOrderUpdate } from './denseSortUpdate';
import { newId, nowIso } from './ids';
import { normalizeMasterIcon } from './normalizeMasterIcon';
import { isUniqueConstraintError } from './sqliteErrors';

export type Category = {
  id: string;
  userId: string;
  name: string;
  kind: CategoryKind;
  accountId: string | null;
  isSystem: boolean;
  icon: string | null;
  sortOrder: number;
};

type DbRow = {
  id: string;
  user_id: string;
  name: string;
  kind: CategoryKind;
  account_id: string | null;
  is_system: number;
  icon: string | null;
  sort_order: number;
};

function mapRow(row: DbRow): Category {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    kind: row.kind,
    accountId: row.account_id,
    isSystem: row.is_system === 1,
    icon: row.icon,
    sortOrder: row.sort_order,
  };
}

export const categoryInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Name is required')
    .max(40, 'Name is too long'),
  kind: z.enum(['income', 'expense']),
  /** Raw icon input; storage write normalizes to one grapheme or null. */
  icon: z.string().trim().max(40).nullable().optional(),
});

export type CategoryInput = z.input<typeof categoryInputSchema>;

export async function listCategories(
  db: AppDatabase,
  userId: string,
  opts?: { kind?: CategoryKind },
): Promise<Category[]> {
  if (opts?.kind) {
    const rows = await db.getAllAsync<DbRow>(
      `SELECT id, user_id, name, kind, account_id, is_system, icon, sort_order
       FROM categories
       WHERE user_id = ? AND account_id IS NULL AND kind = ?
       ORDER BY sort_order ASC, lower(name) ASC`,
      userId,
      opts.kind,
    );
    return rows.map(mapRow);
  }
  const rows = await db.getAllAsync<DbRow>(
    `SELECT id, user_id, name, kind, account_id, is_system, icon, sort_order
     FROM categories
     WHERE user_id = ? AND account_id IS NULL
     ORDER BY sort_order ASC, lower(name) ASC`,
    userId,
  );
  return rows.map(mapRow);
}

export async function getCategory(
  db: AppDatabase,
  userId: string,
  id: string,
): Promise<Category | null> {
  const row = await db.getFirstAsync<DbRow>(
    `SELECT id, user_id, name, kind, account_id, is_system, icon, sort_order
     FROM categories
     WHERE user_id = ? AND id = ?`,
    userId,
    id,
  );
  return row ? mapRow(row) : null;
}

/** System Others for a kind (always global). */
export async function getOthersCategory(
  db: AppDatabase,
  userId: string,
  kind: CategoryKind,
): Promise<Category | null> {
  const row = await db.getFirstAsync<DbRow>(
    `SELECT id, user_id, name, kind, account_id, is_system, icon, sort_order
     FROM categories
     WHERE user_id = ? AND kind = ? AND is_system = 1 AND name = ?
       AND account_id IS NULL`,
    userId,
    kind,
    SYSTEM_CATEGORY_NAME,
  );
  return row ? mapRow(row) : null;
}

export async function createCategory(
  db: AppDatabase,
  userId: string,
  input: CategoryInput,
): Promise<Category> {
  const parsed = categoryInputSchema.parse(input);
  const icon = normalizeMasterIcon(parsed.icon);
  const siblings = await listCategories(db, userId, { kind: parsed.kind });
  const sortOrder = nextSortOrder(siblings.map((c) => c.sortOrder));
  const id = newId();
  const now = nowIso();

  try {
    await runDbWrite(async () => {
      await db.runAsync(
        `INSERT INTO categories (
          id, user_id, name, kind, account_id, is_system, icon, sort_order,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, NULL, 0, ?, ?, ?, ?)`,
        id,
        userId,
        parsed.name,
        parsed.kind,
        icon,
        sortOrder,
        now,
        now,
      );
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new Error('A category with this name already exists for this kind.');
    }
    throw error;
  }

  const created = await getCategory(db, userId, id);
  if (!created) throw new Error('Category was not saved. Please try again.');
  return created;
}

export async function updateCategory(
  db: AppDatabase,
  userId: string,
  id: string,
  input: Partial<CategoryInput>,
): Promise<Category> {
  const existing = await getCategory(db, userId, id);
  if (!existing) throw new Error('Category not found.');
  assertCanEditCategory(existing);

  const merged = categoryInputSchema.parse({
    name: input.name ?? existing.name,
    kind: input.kind ?? existing.kind,
    icon: input.icon !== undefined ? input.icon : existing.icon,
  });
  const icon = normalizeMasterIcon(merged.icon);
  const now = nowIso();

  try {
    await runDbWrite(async () => {
      await db.runAsync(
        `UPDATE categories
         SET name = ?, kind = ?, icon = ?, updated_at = ?
         WHERE user_id = ? AND id = ?`,
        merged.name,
        merged.kind,
        icon,
        now,
        userId,
        id,
      );
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new Error('A category with this name already exists for this kind.');
    }
    throw error;
  }

  const updated = await getCategory(db, userId, id);
  if (!updated) throw new Error('Category was not updated. Please try again.');
  return updated;
}

export async function countTransactionsUsingCategory(
  db: AppDatabase,
  userId: string,
  categoryId: string,
): Promise<number> {
  const row = await db.getFirstAsync<{ c: number }>(
    `SELECT COUNT(*) AS c FROM transactions
     WHERE user_id = ? AND category_id = ?`,
    userId,
    categoryId,
  );
  return row?.c ?? 0;
}

export async function countSubcategoriesForCategory(
  db: AppDatabase,
  userId: string,
  categoryId: string,
): Promise<number> {
  const row = await db.getFirstAsync<{ c: number }>(
    `SELECT COUNT(*) AS c FROM subcategories
     WHERE user_id = ? AND category_id = ? AND account_id IS NULL`,
    userId,
    categoryId,
  );
  return row?.c ?? 0;
}

/**
 * Global subcategory counts per category (one query for list screens).
 * Categories with zero subs are omitted from the map.
 */
export async function countSubcategoriesByCategory(
  db: AppDatabase,
  userId: string,
): Promise<Map<string, number>> {
  const rows = await db.getAllAsync<{ category_id: string; c: number }>(
    `SELECT category_id, COUNT(*) AS c
     FROM subcategories
     WHERE user_id = ? AND account_id IS NULL
     GROUP BY category_id`,
    userId,
  );
  const map = new Map<string, number>();
  for (const row of rows) {
    map.set(row.category_id, row.c);
  }
  return map;
}

/**
 * Delete user category → reassign txs (and recurring) to Others of same kind;
 * delete child subcategories after nulling subcategory_id; then delete category.
 */
export async function deleteCategory(
  db: AppDatabase,
  userId: string,
  id: string,
): Promise<void> {
  const existing = await getCategory(db, userId, id);
  if (!existing) throw new Error('Category not found.');
  assertCanDeleteCategory(existing);

  const others = await getOthersCategory(db, userId, existing.kind);
  if (!others) {
    throw new Error('System Others category is missing. Please reinstall or repair data.');
  }

  const now = nowIso();
  await runDbWrite(async () => {
    await withDbTransaction(db, async () => {
      await db.runAsync(
        `UPDATE transactions
         SET category_id = ?, subcategory_id = NULL, updated_at = ?
         WHERE user_id = ? AND category_id = ?`,
        others.id,
        now,
        userId,
        id,
      );
      await db.runAsync(
        `UPDATE recurring_templates
         SET category_id = ?, subcategory_id = NULL, updated_at = ?
         WHERE user_id = ? AND category_id = ?`,
        others.id,
        now,
        userId,
        id,
      );
      // Any remaining subcategory refs under this parent (defensive).
      await db.runAsync(
        `UPDATE transactions SET subcategory_id = NULL, updated_at = ?
         WHERE user_id = ? AND subcategory_id IN (
           SELECT id FROM subcategories WHERE category_id = ? AND user_id = ?
         )`,
        now,
        userId,
        id,
        userId,
      );
      await db.runAsync(
        `UPDATE recurring_templates SET subcategory_id = NULL, updated_at = ?
         WHERE user_id = ? AND subcategory_id IN (
           SELECT id FROM subcategories WHERE category_id = ? AND user_id = ?
         )`,
        now,
        userId,
        id,
        userId,
      );
      await db.runAsync(
        `DELETE FROM subcategories WHERE user_id = ? AND category_id = ?`,
        userId,
        id,
      );
      await db.runAsync(
        `DELETE FROM categories WHERE user_id = ? AND id = ?`,
        userId,
        id,
      );
    });
  });
}

export async function reorderCategories(
  db: AppDatabase,
  userId: string,
  orderedIds: string[],
): Promise<void> {
  if (orderedIds.length === 0) return;
  const update = buildDenseSortOrderUpdate(
    'categories',
    'id',
    orderedIds,
    userId,
  );
  if (!update) return;
  await runDbWrite(async () => {
    await db.runAsync(update.sql, ...update.params);
  });
}

/**
 * A→Z / Z→A rewrite.
 * When kind is set, only that kind is sorted.
 * When kind is omitted, each kind is sorted independently (sort_order is per kind).
 */
export async function sortCategoriesAlphabetically(
  db: AppDatabase,
  userId: string,
  direction: SortDirection,
  opts?: { kind?: CategoryKind },
): Promise<Category[]> {
  if (opts?.kind) {
    const categories = await listCategories(db, userId, opts);
    const orderedIds = applyAlphabeticalSortOrders(
      categories,
      (c) => c.id,
      (c) => c.name,
      direction,
    ).map((a) => a.id);
    await reorderCategories(db, userId, orderedIds);
    return listCategories(db, userId, opts);
  }

  for (const kind of ['expense', 'income'] as const) {
    const categories = await listCategories(db, userId, { kind });
    const orderedIds = applyAlphabeticalSortOrders(
      categories,
      (c) => c.id,
      (c) => c.name,
      direction,
    ).map((a) => a.id);
    await reorderCategories(db, userId, orderedIds);
  }
  return listCategories(db, userId);
}

/**
 * Ensure system Others exist for a user (existing profiles after migration).
 */
export async function ensureSystemOthersCategories(
  db: AppDatabase,
  userId: string,
): Promise<void> {
  const now = nowIso();
  for (const kind of ['expense', 'income'] as const) {
    const existing = await getOthersCategory(db, userId, kind);
    if (existing) continue;
    const siblings = await listCategories(db, userId, { kind });
    const sortOrder = nextSortOrder(siblings.map((c) => c.sortOrder));
    await db.runAsync(
      `INSERT INTO categories (
        id, user_id, name, kind, account_id, is_system, icon, sort_order,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, NULL, 1, NULL, ?, ?, ?)`,
      newId(),
      userId,
      SYSTEM_CATEGORY_NAME,
      kind,
      sortOrder,
      now,
      now,
    );
  }
}
