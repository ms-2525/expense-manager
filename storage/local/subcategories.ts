/**
 * Subcategories storage (PRD §12.7, §27.7) — always parent-scoped.
 * Order is within parent category. Scope follows category/account (ticket 06).
 */

import { z } from 'zod';

import {
  nextSortOrder,
  planAlphabeticalListOrder,
  type SortDirection,
} from '@/domain/listOrder';
import { assertCanAddSubcategory } from '@/domain/masters';

import { deleteBudgetsForSubcategory } from '@/features/budget/storage/store';
import { clearSmsMappingSubcategoryRefs } from '@/features/smsMappings/storage/store';

import { getCategory } from './categories';
import { runDbWrite, runDbWriteOrInTxn, withDbTransaction, type AppDatabase } from './dbWrite';
import { buildDenseSortOrderUpdate } from './denseSortUpdate';
import { newId, nowIso } from './ids';
import { normalizeMasterIcon } from './normalizeMasterIcon';
import type { MasterListOpts } from './simpleMasters';
import { isUniqueConstraintError } from './sqliteErrors';

export type Subcategory = {
  id: string;
  userId: string;
  categoryId: string;
  name: string;
  accountId: string | null;
  icon: string | null;
  sortOrder: number;
};

type DbRow = {
  id: string;
  user_id: string;
  category_id: string;
  name: string;
  account_id: string | null;
  icon: string | null;
  sort_order: number;
};

function mapRow(row: DbRow): Subcategory {
  return {
    id: row.id,
    userId: row.user_id,
    categoryId: row.category_id,
    name: row.name,
    accountId: row.account_id,
    icon: row.icon,
    sortOrder: row.sort_order,
  };
}

export const subcategoryInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Name is required')
    .max(40, 'Name is too long'),
  /** Raw icon input; storage write normalizes to one grapheme or null. */
  icon: z.string().trim().max(40).nullable().optional(),
});

export type SubcategoryInput = z.input<typeof subcategoryInputSchema>;

export async function listSubcategories(
  db: AppDatabase,
  userId: string,
  categoryId: string,
  opts?: MasterListOpts,
): Promise<Subcategory[]> {
  if (opts?.allAccounts) {
    const rows = await db.getAllAsync<DbRow>(
      `SELECT id, user_id, category_id, name, account_id, icon, sort_order
       FROM subcategories
       WHERE user_id = ? AND category_id = ?
       ORDER BY sort_order ASC, lower(name) ASC`,
      userId,
      categoryId,
    );
    return rows.map(mapRow);
  }
  if (opts?.accountId != null && opts.accountId !== '') {
    const rows = await db.getAllAsync<DbRow>(
      `SELECT id, user_id, category_id, name, account_id, icon, sort_order
       FROM subcategories
       WHERE user_id = ? AND category_id = ? AND account_id = ?
       ORDER BY sort_order ASC, lower(name) ASC`,
      userId,
      categoryId,
      opts.accountId,
    );
    return rows.map(mapRow);
  }
  const rows = await db.getAllAsync<DbRow>(
    `SELECT id, user_id, category_id, name, account_id, icon, sort_order
     FROM subcategories
     WHERE user_id = ? AND category_id = ? AND account_id IS NULL
     ORDER BY sort_order ASC, lower(name) ASC`,
    userId,
    categoryId,
  );
  return rows.map(mapRow);
}

/**
 * All subcategories for a user in scope, ordered by parent category sort
 * then subcategory sort within parent.
 */
export async function listAllSubcategories(
  db: AppDatabase,
  userId: string,
  opts?: MasterListOpts,
): Promise<Subcategory[]> {
  if (opts?.allAccounts) {
    const rows = await db.getAllAsync<DbRow>(
      `SELECT s.id, s.user_id, s.category_id, s.name, s.account_id, s.icon, s.sort_order
       FROM subcategories s
       INNER JOIN categories c
         ON c.id = s.category_id AND c.user_id = s.user_id
       WHERE s.user_id = ?
       ORDER BY c.sort_order ASC, lower(c.name) ASC,
                s.sort_order ASC, lower(s.name) ASC`,
      userId,
    );
    return rows.map(mapRow);
  }
  if (opts?.accountId != null && opts.accountId !== '') {
    const rows = await db.getAllAsync<DbRow>(
      `SELECT s.id, s.user_id, s.category_id, s.name, s.account_id, s.icon, s.sort_order
       FROM subcategories s
       INNER JOIN categories c
         ON c.id = s.category_id AND c.user_id = s.user_id
       WHERE s.user_id = ? AND s.account_id = ?
       ORDER BY c.sort_order ASC, lower(c.name) ASC,
                s.sort_order ASC, lower(s.name) ASC`,
      userId,
      opts.accountId,
    );
    return rows.map(mapRow);
  }
  const rows = await db.getAllAsync<DbRow>(
    `SELECT s.id, s.user_id, s.category_id, s.name, s.account_id, s.icon, s.sort_order
     FROM subcategories s
     INNER JOIN categories c
       ON c.id = s.category_id AND c.user_id = s.user_id
     WHERE s.user_id = ? AND s.account_id IS NULL
     ORDER BY c.sort_order ASC, lower(c.name) ASC,
              s.sort_order ASC, lower(s.name) ASC`,
    userId,
  );
  return rows.map(mapRow);
}

export async function getSubcategory(
  db: AppDatabase,
  userId: string,
  id: string,
): Promise<Subcategory | null> {
  const row = await db.getFirstAsync<DbRow>(
    `SELECT id, user_id, category_id, name, account_id, icon, sort_order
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
  opts?: { accountId?: string | null },
): Promise<Subcategory> {
  const parent = await getCategory(db, userId, categoryId);
  if (!parent) throw new Error('Category not found.');
  assertCanAddSubcategory(parent);

  const parsed = subcategoryInputSchema.parse(input);
  const icon = normalizeMasterIcon(parsed.icon);
  // Prefer explicit accountId; otherwise inherit parent scope.
  const accountId =
    opts?.accountId !== undefined
      ? opts.accountId != null && opts.accountId !== ''
        ? opts.accountId
        : null
      : parent.accountId;
  const siblings = await listSubcategories(db, userId, categoryId, {
    accountId: accountId ?? undefined,
  });
  const sortOrder = nextSortOrder(siblings.map((s) => s.sortOrder));
  const id = newId();
  const now = nowIso();

  try {
    await runDbWriteOrInTxn(db, async () => {
      await db.runAsync(
        `INSERT INTO subcategories (
          id, user_id, category_id, name, account_id, icon, sort_order, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        id,
        userId,
        categoryId,
        parsed.name,
        accountId,
        icon,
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

export type SubcategoryUpdateInput = SubcategoryInput & {
  /** When set, re-parent under this category (non-system only). */
  categoryId?: string;
};

export async function updateSubcategory(
  db: AppDatabase,
  userId: string,
  id: string,
  input: SubcategoryUpdateInput,
): Promise<Subcategory> {
  const existing = await getSubcategory(db, userId, id);
  if (!existing) throw new Error('Subcategory not found.');

  const parsed = subcategoryInputSchema.parse(input);
  const icon =
    parsed.icon !== undefined
      ? normalizeMasterIcon(parsed.icon)
      : existing.icon;
  const now = nowIso();

  let nextCategoryId = existing.categoryId;
  let sortOrder = existing.sortOrder;

  if (input.categoryId != null && input.categoryId !== existing.categoryId) {
    const parent = await getCategory(db, userId, input.categoryId);
    if (!parent) throw new Error('Category not found.');
    assertCanAddSubcategory(parent);
    const currentParent = await getCategory(db, userId, existing.categoryId);
    if (currentParent && parent.kind !== currentParent.kind) {
      throw new Error(
        'Subcategory can only move to another category of the same kind.',
      );
    }
    nextCategoryId = parent.id;
    const siblings = await listSubcategories(db, userId, nextCategoryId, {
      accountId: existing.accountId ?? undefined,
    });
    sortOrder = nextSortOrder(siblings.map((s) => s.sortOrder));
  }

  try {
    await runDbWrite(async () => {
      await db.runAsync(
        `UPDATE subcategories
         SET name = ?, icon = ?, category_id = ?, sort_order = ?, updated_at = ?
         WHERE user_id = ? AND id = ?`,
        parsed.name,
        icon,
        nextCategoryId,
        sortOrder,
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
      await deleteBudgetsForSubcategory(db, userId, id);
      await clearSmsMappingSubcategoryRefs(db, userId, id);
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
  opts?: MasterListOpts,
): Promise<Subcategory[]> {
  const rows = await listSubcategories(db, userId, categoryId, opts);
  const plan = planAlphabeticalListOrder(rows, {
    getId: (s) => s.id,
    getSortKey: (s) => s.name,
    direction,
  });
  for (const ids of plan.orderedIdGroups) {
    await reorderSubcategories(db, userId, ids);
  }
  return plan.rows;
}

export type { MasterListOpts, SortDirection };
