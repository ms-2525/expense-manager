/**
 * Payment modes storage (PRD §12.4, §27.8) — Global scope only (ticket 04).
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
import { normalizeOptionalText } from './normalizeOptionalText';
import { isUniqueConstraintError } from './sqliteErrors';

export type PaymentMode = {
  id: string;
  userId: string;
  name: string;
  accountId: string | null;
  icon: string | null;
  sortOrder: number;
};

type DbRow = {
  id: string;
  user_id: string;
  name: string;
  account_id: string | null;
  icon: string | null;
  sort_order: number;
};

function mapRow(row: DbRow): PaymentMode {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    accountId: row.account_id,
    icon: row.icon,
    sortOrder: row.sort_order,
  };
}

export const paymentModeInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Name is required')
    .max(40, 'Name is too long'),
  icon: z.string().trim().max(64).nullable().optional(),
});

export type PaymentModeInput = z.input<typeof paymentModeInputSchema>;

export async function listPaymentModes(
  db: AppDatabase,
  userId: string,
): Promise<PaymentMode[]> {
  const rows = await db.getAllAsync<DbRow>(
    `SELECT id, user_id, name, account_id, icon, sort_order
     FROM payment_modes
     WHERE user_id = ? AND account_id IS NULL
     ORDER BY sort_order ASC, lower(name) ASC`,
    userId,
  );
  return rows.map(mapRow);
}

export async function getPaymentMode(
  db: AppDatabase,
  userId: string,
  id: string,
): Promise<PaymentMode | null> {
  const row = await db.getFirstAsync<DbRow>(
    `SELECT id, user_id, name, account_id, icon, sort_order
     FROM payment_modes
     WHERE user_id = ? AND id = ?`,
    userId,
    id,
  );
  return row ? mapRow(row) : null;
}

export async function createPaymentMode(
  db: AppDatabase,
  userId: string,
  input: PaymentModeInput,
): Promise<PaymentMode> {
  const parsed = paymentModeInputSchema.parse(input);
  const icon = normalizeOptionalText(parsed.icon);
  const existing = await listPaymentModes(db, userId);
  const sortOrder = nextSortOrder(existing.map((m) => m.sortOrder));
  const id = newId();
  const now = nowIso();

  try {
    await runDbWrite(async () => {
      await db.runAsync(
        `INSERT INTO payment_modes (
          id, user_id, name, account_id, icon, sort_order, created_at, updated_at
        ) VALUES (?, ?, ?, NULL, ?, ?, ?, ?)`,
        id,
        userId,
        parsed.name,
        icon,
        sortOrder,
        now,
        now,
      );
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new Error('A payment mode with this name already exists.');
    }
    throw error;
  }

  const created = await getPaymentMode(db, userId, id);
  if (!created) throw new Error('Payment mode was not saved. Please try again.');
  return created;
}

export async function updatePaymentMode(
  db: AppDatabase,
  userId: string,
  id: string,
  input: PaymentModeInput,
): Promise<PaymentMode> {
  const existing = await getPaymentMode(db, userId, id);
  if (!existing) throw new Error('Payment mode not found.');

  const parsed = paymentModeInputSchema.parse(input);
  const icon = normalizeOptionalText(parsed.icon);
  const now = nowIso();

  try {
    await runDbWrite(async () => {
      await db.runAsync(
        `UPDATE payment_modes
         SET name = ?, icon = ?, updated_at = ?
         WHERE user_id = ? AND id = ?`,
        parsed.name,
        icon,
        now,
        userId,
        id,
      );
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new Error('A payment mode with this name already exists.');
    }
    throw error;
  }

  const updated = await getPaymentMode(db, userId, id);
  if (!updated) {
    throw new Error('Payment mode was not updated. Please try again.');
  }
  return updated;
}

export async function countTransactionsUsingPaymentMode(
  db: AppDatabase,
  userId: string,
  modeId: string,
): Promise<number> {
  const row = await db.getFirstAsync<{ c: number }>(
    `SELECT COUNT(*) AS c FROM transactions
     WHERE user_id = ? AND payment_mode_id = ?`,
    userId,
    modeId,
  );
  return row?.c ?? 0;
}

/** Delete mode → clear payment_mode_id on transactions. */
export async function deletePaymentMode(
  db: AppDatabase,
  userId: string,
  id: string,
): Promise<void> {
  const existing = await getPaymentMode(db, userId, id);
  if (!existing) throw new Error('Payment mode not found.');

  const now = nowIso();
  await runDbWrite(async () => {
    await withDbTransaction(db, async () => {
      await db.runAsync(
        `UPDATE transactions SET payment_mode_id = NULL, updated_at = ?
         WHERE user_id = ? AND payment_mode_id = ?`,
        now,
        userId,
        id,
      );
      await db.runAsync(
        `UPDATE recurring_templates SET payment_mode_id = NULL, updated_at = ?
         WHERE user_id = ? AND payment_mode_id = ?`,
        now,
        userId,
        id,
      );
      await db.runAsync(
        `DELETE FROM payment_modes WHERE user_id = ? AND id = ?`,
        userId,
        id,
      );
    });
  });
}

export async function reorderPaymentModes(
  db: AppDatabase,
  userId: string,
  orderedIds: string[],
): Promise<void> {
  if (orderedIds.length === 0) return;
  const update = buildDenseSortOrderUpdate(
    'payment_modes',
    'id',
    orderedIds,
    userId,
  );
  if (!update) return;
  await runDbWrite(async () => {
    await db.runAsync(update.sql, ...update.params);
  });
}

export async function sortPaymentModesAlphabetically(
  db: AppDatabase,
  userId: string,
  direction: SortDirection,
): Promise<PaymentMode[]> {
  const modes = await listPaymentModes(db, userId);
  const orderedIds = applyAlphabeticalSortOrders(
    modes,
    (m) => m.id,
    (m) => m.name,
    direction,
  ).map((a) => a.id);
  await reorderPaymentModes(db, userId, orderedIds);
  return listPaymentModes(db, userId);
}
