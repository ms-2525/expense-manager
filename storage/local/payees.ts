/**
 * Payees / payers storage (PRD §12.5, §27.10) — Global scope only (ticket 04).
 */

import { z } from 'zod';

import {
  applyAlphabeticalSortOrders,
  nextSortOrder,
  type SortDirection,
} from '@/domain/listOrder';

import { runDbWrite, withDbTransaction, type AppDatabase } from './dbWrite';
import { buildDenseSortOrderUpdate } from './denseSortUpdate';
import { newId, nowIso } from './ids';
import { isUniqueConstraintError } from './sqliteErrors';

export type Payee = {
  id: string;
  userId: string;
  name: string;
  accountId: string | null;
  sortOrder: number;
};

type DbRow = {
  id: string;
  user_id: string;
  name: string;
  account_id: string | null;
  sort_order: number;
};

function mapRow(row: DbRow): Payee {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    accountId: row.account_id,
    sortOrder: row.sort_order,
  };
}

export const payeeInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Name is required')
    .max(80, 'Name is too long'),
});

export type PayeeInput = z.infer<typeof payeeInputSchema>;

export async function listPayees(
  db: AppDatabase,
  userId: string,
): Promise<Payee[]> {
  const rows = await db.getAllAsync<DbRow>(
    `SELECT id, user_id, name, account_id, sort_order
     FROM payees
     WHERE user_id = ? AND account_id IS NULL
     ORDER BY sort_order ASC, lower(name) ASC`,
    userId,
  );
  return rows.map(mapRow);
}

export async function getPayee(
  db: AppDatabase,
  userId: string,
  id: string,
): Promise<Payee | null> {
  const row = await db.getFirstAsync<DbRow>(
    `SELECT id, user_id, name, account_id, sort_order
     FROM payees
     WHERE user_id = ? AND id = ?`,
    userId,
    id,
  );
  return row ? mapRow(row) : null;
}

export async function createPayee(
  db: AppDatabase,
  userId: string,
  input: PayeeInput,
): Promise<Payee> {
  const parsed = payeeInputSchema.parse(input);
  const existing = await listPayees(db, userId);
  const sortOrder = nextSortOrder(existing.map((p) => p.sortOrder));
  const id = newId();
  const now = nowIso();

  try {
    await runDbWrite(async () => {
      await db.runAsync(
        `INSERT INTO payees (
          id, user_id, name, account_id, sort_order, created_at, updated_at
        ) VALUES (?, ?, ?, NULL, ?, ?, ?)`,
        id,
        userId,
        parsed.name,
        sortOrder,
        now,
        now,
      );
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new Error('A payee with this name already exists.');
    }
    throw error;
  }

  const created = await getPayee(db, userId, id);
  if (!created) throw new Error('Payee was not saved. Please try again.');
  return created;
}

export async function updatePayee(
  db: AppDatabase,
  userId: string,
  id: string,
  input: PayeeInput,
): Promise<Payee> {
  const existing = await getPayee(db, userId, id);
  if (!existing) throw new Error('Payee not found.');

  const parsed = payeeInputSchema.parse(input);
  const now = nowIso();

  try {
    await runDbWrite(async () => {
      await db.runAsync(
        `UPDATE payees SET name = ?, updated_at = ?
         WHERE user_id = ? AND id = ?`,
        parsed.name,
        now,
        userId,
        id,
      );
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new Error('A payee with this name already exists.');
    }
    throw error;
  }

  const updated = await getPayee(db, userId, id);
  if (!updated) throw new Error('Payee was not updated. Please try again.');
  return updated;
}

export async function countTransactionsUsingPayee(
  db: AppDatabase,
  userId: string,
  payeeId: string,
): Promise<number> {
  const row = await db.getFirstAsync<{ c: number }>(
    `SELECT COUNT(*) AS c FROM transactions
     WHERE user_id = ? AND payee_id = ?`,
    userId,
    payeeId,
  );
  return row?.c ?? 0;
}

/** Delete payee → clear payee_id on transactions. */
export async function deletePayee(
  db: AppDatabase,
  userId: string,
  id: string,
): Promise<void> {
  const existing = await getPayee(db, userId, id);
  if (!existing) throw new Error('Payee not found.');

  const now = nowIso();
  await runDbWrite(async () => {
    await withDbTransaction(db, async () => {
      await db.runAsync(
        `UPDATE transactions SET payee_id = NULL, updated_at = ?
         WHERE user_id = ? AND payee_id = ?`,
        now,
        userId,
        id,
      );
      await db.runAsync(
        `UPDATE recurring_templates SET payee_id = NULL, updated_at = ?
         WHERE user_id = ? AND payee_id = ?`,
        now,
        userId,
        id,
      );
      await db.runAsync(
        `DELETE FROM payees WHERE user_id = ? AND id = ?`,
        userId,
        id,
      );
    });
  });
}

export async function reorderPayees(
  db: AppDatabase,
  userId: string,
  orderedIds: string[],
): Promise<void> {
  if (orderedIds.length === 0) return;
  const update = buildDenseSortOrderUpdate('payees', 'id', orderedIds, userId);
  if (!update) return;
  await runDbWrite(async () => {
    await db.runAsync(update.sql, ...update.params);
  });
}

export async function sortPayeesAlphabetically(
  db: AppDatabase,
  userId: string,
  direction: SortDirection,
): Promise<Payee[]> {
  const payees = await listPayees(db, userId);
  const orderedIds = applyAlphabeticalSortOrders(
    payees,
    (p) => p.id,
    (p) => p.name,
    direction,
  ).map((a) => a.id);
  await reorderPayees(db, userId, orderedIds);
  return listPayees(db, userId);
}
