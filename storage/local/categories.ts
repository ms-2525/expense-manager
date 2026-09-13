/**
 * Categories storage (PRD §12.7, §27.6).
 * System Others (income + expense): reorderable, not editable/deletable.
 * Scope: Global by default; pass accountId for Account-wise (ticket 06).
 */

import { z } from 'zod';

import {
  nextSortOrder,
  planAlphabeticalListOrder,
  type SortDirection,
} from '@/domain/listOrder';
import {
  assertCanDeleteCategory,
  assertCanEditCategory,
  assertInvestmentCategoryWrite,
  normalizeCategoryInvestmentFlag,
  type CategoryKind,
  SYSTEM_CATEGORY_NAME,
  SYSTEM_OTHERS_ICON,
} from '@/domain/masters';

import { runDbWrite, runDbWriteOrInTxn, withDbTransaction, type AppDatabase } from './dbWrite';
import { buildDenseSortOrderUpdate } from './denseSortUpdate';
import { clearAccountLedgerMemoryCache } from './accountLedgerMemoryCache';
import { invalidateGlobalRecentPaintCache } from './globalRecentPaintCache';
import { invalidateHomeMoneyPaintCache } from './homeMoneyPaintCache';
import { newId, nowIso } from './ids';
import { masterListWhere, type MasterListOpts } from './masterListWhere';
import { normalizeMasterIcon } from './normalizeMasterIcon';
import { bumpPaintEpoch } from './paintEpoch';
import { isUniqueConstraintError } from './sqliteErrors';
import { deleteBudgetsForCategory } from '@/features/budget/storage/store';
import { clearSmsMappingCategoryRefs } from '@/features/smsMappings/storage/store';

/** Flag change rebuckets Home + list kind tags (Inv) without rewriting txs. */
function invalidatePaintsForInvestmentFlagChange(userId: string): void {
  bumpPaintEpoch();
  invalidateHomeMoneyPaintCache(userId);
  invalidateGlobalRecentPaintCache(userId);
  // All account ledgers may show Inv kind tags for this category.
  clearAccountLedgerMemoryCache();
}

export type Category = {
  id: string;
  userId: string;
  name: string;
  kind: CategoryKind;
  accountId: string | null;
  isSystem: boolean;
  /** Expense-only reporting flag; never true for income / system Others. */
  isInvestment: boolean;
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
  is_investment: number;
  icon: string | null;
  sort_order: number;
};

const CATEGORY_SELECT =
  'id, user_id, name, kind, account_id, is_system, is_investment, icon, sort_order';

function mapRow(row: DbRow): Category {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    kind: row.kind,
    accountId: row.account_id,
    isSystem: row.is_system === 1,
    isInvestment: row.is_investment === 1,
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
  /** Expense categories only; ignored/false for income. */
  isInvestment: z.boolean().optional(),
});

export type CategoryInput = z.input<typeof categoryInputSchema>;

export type CategoryListOpts = MasterListOpts & {
  kind?: CategoryKind;
};

function listWhereSql(opts?: CategoryListOpts): {
  sql: string;
  params: (string | number)[];
} {
  const where = masterListWhere(opts);
  if (!opts?.kind) return where;
  return {
    sql: `${where.sql} AND kind = ?`,
    params: [...where.params, opts.kind],
  };
}

export async function listCategories(
  db: AppDatabase,
  userId: string,
  opts?: CategoryListOpts,
): Promise<Category[]> {
  const where = listWhereSql(opts);
  const rows = await db.getAllAsync<DbRow>(
    `SELECT ${CATEGORY_SELECT}
     FROM categories
     WHERE ${where.sql}
     ORDER BY sort_order ASC, lower(name) ASC`,
    userId,
    ...where.params,
  );
  return rows.map(mapRow);
}

export async function getCategory(
  db: AppDatabase,
  userId: string,
  id: string,
): Promise<Category | null> {
  const row = await db.getFirstAsync<DbRow>(
    `SELECT ${CATEGORY_SELECT}
     FROM categories
     WHERE user_id = ? AND id = ?`,
    userId,
    id,
  );
  return row ? mapRow(row) : null;
}

/** System Others for a kind (global or per-account when Account-wise). */
export async function getOthersCategory(
  db: AppDatabase,
  userId: string,
  kind: CategoryKind,
  opts?: { accountId?: string | null },
): Promise<Category | null> {
  const accountId =
    opts?.accountId != null && opts.accountId !== '' ? opts.accountId : null;
  if (accountId) {
    const row = await db.getFirstAsync<DbRow>(
      `SELECT ${CATEGORY_SELECT}
       FROM categories
       WHERE user_id = ? AND kind = ? AND is_system = 1 AND name = ?
         AND account_id = ?`,
      userId,
      kind,
      SYSTEM_CATEGORY_NAME,
      accountId,
    );
    return row ? mapRow(row) : null;
  }
  const row = await db.getFirstAsync<DbRow>(
    `SELECT ${CATEGORY_SELECT}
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
  opts?: { accountId?: string | null },
): Promise<Category> {
  const parsed = categoryInputSchema.parse(input);
  const icon = normalizeMasterIcon(parsed.icon);
  const isInvestment = normalizeCategoryInvestmentFlag(
    parsed.kind,
    parsed.isInvestment,
  );
  assertInvestmentCategoryWrite({
    kind: parsed.kind,
    isInvestment,
    name: parsed.name,
    isSystem: false,
  });
  const accountId =
    opts?.accountId != null && opts.accountId !== '' ? opts.accountId : null;
  const siblings = await listCategories(db, userId, {
    kind: parsed.kind,
    accountId: accountId ?? undefined,
  });
  const sortOrder = nextSortOrder(siblings.map((c) => c.sortOrder));
  const id = newId();
  const now = nowIso();

  try {
    await runDbWriteOrInTxn(db, async () => {
      await db.runAsync(
        `INSERT INTO categories (
          id, user_id, name, kind, account_id, is_system, is_investment, icon, sort_order,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?)`,
        id,
        userId,
        parsed.name,
        parsed.kind,
        accountId,
        isInvestment ? 1 : 0,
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
  // Investment flag affects Home period-flow + list kind tags (F1).
  if (created.isInvestment) {
    invalidatePaintsForInvestmentFlagChange(userId);
  }
  return created;
}

/**
 * Ensure system Others for one account when categories are Account-wise.
 * Used on new account create and after Global→Account-wise conversion gaps.
 */
export async function ensureSystemOthersForAccount(
  db: AppDatabase,
  userId: string,
  accountId: string,
): Promise<void> {
  const now = nowIso();
  for (const kind of ['expense', 'income'] as const) {
    const existing = await getOthersCategory(db, userId, kind, { accountId });
    if (existing) {
      if (!existing.icon || existing.icon === 'S') {
        await db.runAsync(
          `UPDATE categories SET icon = ?, updated_at = ?
           WHERE user_id = ? AND id = ?`,
          SYSTEM_OTHERS_ICON,
          now,
          userId,
          existing.id,
        );
      }
      continue;
    }
    const siblings = await listCategories(db, userId, { kind, accountId });
    const sortOrder = nextSortOrder(siblings.map((c) => c.sortOrder));
    await db.runAsync(
      `INSERT INTO categories (
        id, user_id, name, kind, account_id, is_system, is_investment, icon, sort_order,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, 1, 0, ?, ?, ?, ?)`,
      newId(),
      userId,
      SYSTEM_CATEGORY_NAME,
      kind,
      accountId,
      SYSTEM_OTHERS_ICON,
      sortOrder,
      now,
      now,
    );
  }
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
    isInvestment:
      input.isInvestment !== undefined
        ? input.isInvestment
        : existing.isInvestment,
  });
  const icon = normalizeMasterIcon(merged.icon);
  // K2: do not silent-clear — reject income + investment before normalize.
  if (merged.kind === 'income' && merged.isInvestment === true) {
    assertInvestmentCategoryWrite({
      kind: 'income',
      isInvestment: true,
      name: merged.name,
      isSystem: false,
    });
  }
  const isInvestment = normalizeCategoryInvestmentFlag(
    merged.kind,
    merged.isInvestment,
  );
  assertInvestmentCategoryWrite({
    kind: merged.kind,
    isInvestment,
    name: merged.name,
    isSystem: false,
  });
  const now = nowIso();

  try {
    await runDbWrite(async () => {
      await db.runAsync(
        `UPDATE categories
         SET name = ?, kind = ?, icon = ?, is_investment = ?, updated_at = ?
         WHERE user_id = ? AND id = ?`,
        merged.name,
        merged.kind,
        icon,
        isInvestment ? 1 : 0,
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
  // Flag toggle rebuckets Home + list Inv tags without rewriting txs (F1).
  if (existing.isInvestment !== updated.isInvestment) {
    invalidatePaintsForInvestmentFlagChange(userId);
  }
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
     WHERE user_id = ? AND category_id = ?`,
    userId,
    categoryId,
  );
  return row?.c ?? 0;
}

/**
 * Subcategory counts per category (one query for list screens).
 * Categories with zero subs are omitted from the map.
 * When accountId is set, only subs for that account (or all under parent if omitted).
 */
export async function countSubcategoriesByCategory(
  db: AppDatabase,
  userId: string,
  opts?: { accountId?: string | null },
): Promise<Map<string, number>> {
  const accountId =
    opts?.accountId != null && opts.accountId !== '' ? opts.accountId : null;
  let rows: { category_id: string; c: number }[];
  if (accountId) {
    rows = await db.getAllAsync<{ category_id: string; c: number }>(
      `SELECT category_id, COUNT(*) AS c
       FROM subcategories
       WHERE user_id = ? AND account_id = ?
       GROUP BY category_id`,
      userId,
      accountId,
    );
  } else {
    rows = await db.getAllAsync<{ category_id: string; c: number }>(
      `SELECT category_id, COUNT(*) AS c
       FROM subcategories
       WHERE user_id = ? AND account_id IS NULL
       GROUP BY category_id`,
      userId,
    );
  }
  const map = new Map<string, number>();
  for (const row of rows) {
    map.set(row.category_id, row.c);
  }
  return map;
}

/**
 * Delete user category → reassign txs (and recurring) to Others of same kind/scope;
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

  const others = await getOthersCategory(db, userId, existing.kind, {
    accountId: existing.accountId,
  });
  if (!others) {
    throw new Error(
      'System Others category is missing. Please reinstall or repair data.',
    );
  }

  const now = nowIso();
  await runDbWrite(async () => {
    await withDbTransaction(db, async () => {
      await deleteBudgetsForCategory(db, userId, id);
      await clearSmsMappingCategoryRefs(db, userId, id);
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
  // Reassign to Others may move investment spends back to lifestyle expense.
  if (existing.isInvestment) {
    invalidatePaintsForInvestmentFlagChange(userId);
  }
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
 * A→Z / Z→A rewrite — same domain plan + dense reorder as every other list.
 * When kind is omitted, sort_order is independent per kind (`getPartitionKey`).
 */
export async function sortCategoriesAlphabetically(
  db: AppDatabase,
  userId: string,
  direction: SortDirection,
  opts?: CategoryListOpts,
): Promise<Category[]> {
  const categories = await listCategories(db, userId, opts);
  const { rows, orderedIdGroups } = planAlphabeticalListOrder(categories, {
    getId: (c) => c.id,
    getSortKey: (c) => c.name,
    direction,
    // Per-kind dense order only when listing both kinds together.
    getPartitionKey: opts?.kind ? undefined : (c) => c.kind,
  });

  await runDbWrite(async () => {
    for (const orderedIds of orderedIdGroups) {
      if (orderedIds.length === 0) continue;
      const update = buildDenseSortOrderUpdate(
        'categories',
        'id',
        orderedIds,
        userId,
      );
      if (!update) continue;
      await db.runAsync(update.sql, ...update.params);
    }
  });

  return rows;
}

/**
 * Ensure global system Others exist for a user (existing profiles after migration).
 * Also backfills the grey “S” icon on any system Others rows still missing one
 * (global + account-wise).
 */
export async function ensureSystemOthersCategories(
  db: AppDatabase,
  userId: string,
): Promise<void> {
  const now = nowIso();

  // One-shot icon backfill: null/empty or legacy plain "S" → U+1F162 (all scopes).
  await db.runAsync(
    `UPDATE categories
     SET icon = ?, updated_at = ?
     WHERE user_id = ?
       AND is_system = 1
       AND name = ?
       AND (icon IS NULL OR TRIM(icon) = '' OR icon = 'S')`,
    SYSTEM_OTHERS_ICON,
    now,
    userId,
    SYSTEM_CATEGORY_NAME,
  );

  for (const kind of ['expense', 'income'] as const) {
    const existing = await getOthersCategory(db, userId, kind);
    if (existing) continue;
    const siblings = await listCategories(db, userId, { kind });
    const sortOrder = nextSortOrder(siblings.map((c) => c.sortOrder));
    await db.runAsync(
      `INSERT INTO categories (
        id, user_id, name, kind, account_id, is_system, is_investment, icon, sort_order,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, NULL, 1, 0, ?, ?, ?, ?)`,
      newId(),
      userId,
      SYSTEM_CATEGORY_NAME,
      kind,
      SYSTEM_OTHERS_ICON,
      sortOrder,
      now,
      now,
    );
  }
}

export type { MasterListOpts, SortDirection };
