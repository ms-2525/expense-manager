/**
 * Budget SQLite CRUD. Write path: Zod shape → assertWrite → INSERT/UPDATE.
 * Storage does not import UI. Parked over-check stays unwired.
 */

import { z } from 'zod';

import { ISO_DATE_PATTERN } from '@/domain/dates';
import type { AppDatabase } from '@/storage/local/dbWrite';
import { runDbWrite, withDbTransaction } from '@/storage/local/dbWrite';
import { newId, nowIso } from '@/storage/local/ids';

import {
  assertWrite,
  BudgetConstraintError,
  BUDGET_GRAINS,
  planChildDatesOnParentEdit,
  type BudgetDefinition,
  type BudgetGrain,
} from '../domain';

export type BudgetRow = BudgetDefinition & {
  userId: string;
  createdAt: string;
  updatedAt: string;
};

export const budgetWriteSchema = z.object({
  categoryId: z.string().min(1, 'Pick a category.'),
  subcategoryId: z.string().min(1).nullable(),
  parentBudgetId: z.string().min(1).nullable(),
  grain: z.enum(BUDGET_GRAINS),
  amountMinor: z
    .number()
    .int()
    .positive('Enter an amount greater than zero.'),
  startIso: z.string().regex(ISO_DATE_PATTERN),
  endIso: z.string().regex(ISO_DATE_PATTERN).nullable(),
});

export type BudgetWriteInput = z.input<typeof budgetWriteSchema>;

type DbRow = {
  id: string;
  user_id: string;
  category_id: string;
  subcategory_id: string | null;
  parent_budget_id: string | null;
  grain: BudgetGrain;
  amount_minor: number;
  start_iso: string;
  end_iso: string | null;
  created_at: string;
  updated_at: string;
};

const SELECT_COLS =
  'id, user_id, category_id, subcategory_id, parent_budget_id, grain, amount_minor, start_iso, end_iso, created_at, updated_at';

function mapRow(row: DbRow): BudgetRow {
  return {
    id: row.id,
    userId: row.user_id,
    categoryId: row.category_id,
    subcategoryId: row.subcategory_id,
    parentBudgetId: row.parent_budget_id,
    grain: row.grain,
    amountMinor: row.amount_minor,
    startIso: row.start_iso,
    endIso: row.end_iso,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toDefinition(row: BudgetRow): BudgetDefinition {
  return {
    id: row.id,
    categoryId: row.categoryId,
    subcategoryId: row.subcategoryId,
    parentBudgetId: row.parentBudgetId,
    grain: row.grain,
    amountMinor: row.amountMinor,
    startIso: row.startIso,
    endIso: row.endIso,
  };
}

function parseWrite(input: BudgetWriteInput) {
  return budgetWriteSchema.parse(input);
}

export async function listBudgets(
  db: AppDatabase,
  userId: string,
): Promise<BudgetRow[]> {
  const rows = await db.getAllAsync<DbRow>(
    `SELECT ${SELECT_COLS} FROM budgets WHERE user_id = ? ORDER BY start_iso ASC, id ASC`,
    userId,
  );
  return rows.map(mapRow);
}

export async function getBudget(
  db: AppDatabase,
  userId: string,
  id: string,
): Promise<BudgetRow | null> {
  const row = await db.getFirstAsync<DbRow>(
    `SELECT ${SELECT_COLS} FROM budgets WHERE user_id = ? AND id = ?`,
    userId,
    id,
  );
  return row ? mapRow(row) : null;
}

export async function countBudgetsForUser(
  db: AppDatabase,
  userId: string,
): Promise<number> {
  const row = await db.getFirstAsync<{ c: number }>(
    `SELECT COUNT(*) AS c FROM budgets WHERE user_id = ?`,
    userId,
  );
  return row?.c ?? 0;
}

export async function countBudgetsForCategory(
  db: AppDatabase,
  userId: string,
  categoryId: string,
): Promise<number> {
  const row = await db.getFirstAsync<{ c: number }>(
    `SELECT COUNT(*) AS c FROM budgets WHERE user_id = ? AND category_id = ?`,
    userId,
    categoryId,
  );
  return row?.c ?? 0;
}

async function existingDefinitions(
  db: AppDatabase,
  userId: string,
): Promise<BudgetDefinition[]> {
  const rows = await listBudgets(db, userId);
  return rows.map(toDefinition);
}

function assertOrThrow(
  payload: BudgetDefinition,
  existing: readonly BudgetDefinition[],
): void {
  const result = assertWrite({ payload, existing });
  if (!result.ok) throw new BudgetConstraintError(result.error);
}

export async function createBudget(
  db: AppDatabase,
  userId: string,
  input: BudgetWriteInput,
): Promise<BudgetRow> {
  const parsed = parseWrite(input);
  const id = newId();
  const payload: BudgetDefinition = { id, ...parsed };
  const now = nowIso();
  await runDbWrite(async () => {
    assertOrThrow(payload, await existingDefinitions(db, userId));
    await db.runAsync(
      `INSERT INTO budgets (
         id, user_id, category_id, subcategory_id, parent_budget_id,
         grain, amount_minor, start_iso, end_iso, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      userId,
      parsed.categoryId,
      parsed.subcategoryId,
      parsed.parentBudgetId,
      parsed.grain,
      parsed.amountMinor,
      parsed.startIso,
      parsed.endIso,
      now,
      now,
    );
  });
  const created = await getBudget(db, userId, id);
  if (!created) throw new Error('Budget was not created. Please try again.');
  return created;
}

export async function updateBudget(
  db: AppDatabase,
  userId: string,
  id: string,
  input: BudgetWriteInput,
): Promise<BudgetRow> {
  const existingRow = await getBudget(db, userId, id);
  if (!existingRow) throw new Error('Budget not found.');
  const parsed = parseWrite(input);
  const payload: BudgetDefinition = { id, ...parsed };
  const now = nowIso();
  const childDateUpdates: { id: string; startIso: string; endIso: string | null }[] =
    [];
  await runDbWrite(async () => {
    const existing = await existingDefinitions(db, userId);
    assertOrThrow(payload, existing);
    if (parsed.parentBudgetId == null) {
      for (const child of existing) {
        if (child.parentBudgetId !== id) continue;
        const planned = planChildDatesOnParentEdit({
          previousParent: existingRow,
          nextParent: payload,
          child,
        });
        if (!planned) {
          throw new BudgetConstraintError({ code: 'sub_dates_outside_parent' });
        }
        if (planned.startIso === child.startIso && planned.endIso === child.endIso) {
          continue;
        }
        childDateUpdates.push({ id: child.id, ...planned });
      }
    }
    await withDbTransaction(db, async () => {
      await db.runAsync(
        `UPDATE budgets
         SET category_id = ?, subcategory_id = ?, parent_budget_id = ?,
             grain = ?, amount_minor = ?, start_iso = ?, end_iso = ?, updated_at = ?
         WHERE user_id = ? AND id = ?`,
        parsed.categoryId,
        parsed.subcategoryId,
        parsed.parentBudgetId,
        parsed.grain,
        parsed.amountMinor,
        parsed.startIso,
        parsed.endIso,
        now,
        userId,
        id,
      );
      for (const child of childDateUpdates) {
        await db.runAsync(
          `UPDATE budgets
           SET start_iso = ?, end_iso = ?, updated_at = ?
           WHERE user_id = ? AND id = ?`,
          child.startIso,
          child.endIso,
          now,
          userId,
          child.id,
        );
      }
    });
  });
  const updated = await getBudget(db, userId, id);
  if (!updated) throw new Error('Budget was not updated. Please try again.');
  return updated;
}

export async function deleteBudget(
  db: AppDatabase,
  userId: string,
  id: string,
): Promise<void> {
  await runDbWrite(async () => {
    await withDbTransaction(db, async () => {
      await db.runAsync(
        `DELETE FROM budgets WHERE user_id = ? AND parent_budget_id = ?`,
        userId,
        id,
      );
      await db.runAsync(
        `DELETE FROM budgets WHERE user_id = ? AND id = ?`,
        userId,
        id,
      );
    });
  });
}

export async function deleteBudgetsForCategory(
  db: AppDatabase,
  userId: string,
  categoryId: string,
): Promise<void> {
  await db.runAsync(
    `DELETE FROM budgets WHERE user_id = ? AND category_id = ?`,
    userId,
    categoryId,
  );
}

export async function deleteBudgetsForSubcategory(
  db: AppDatabase,
  userId: string,
  subcategoryId: string,
): Promise<void> {
  await db.runAsync(
    `DELETE FROM budgets WHERE user_id = ? AND subcategory_id = ?`,
    userId,
    subcategoryId,
  );
}

export async function deleteAllBudgetsForUser(
  db: AppDatabase,
  userId: string,
): Promise<void> {
  await db.runAsync(`DELETE FROM budgets WHERE user_id = ?`, userId);
}
