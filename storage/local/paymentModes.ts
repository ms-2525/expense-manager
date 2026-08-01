/**
 * Payment modes storage (PRD §12.4, §27.8).
 * CRUD / reorder / A→Z via shared simple-master path; icon normalize at write (04a).
 * Scope: Global by default; pass accountId for Account-wise (ticket 06).
 */

import { z } from 'zod';

import type { SortDirection } from '@/domain/listOrder';

import { runDbWrite, withDbTransaction, type AppDatabase } from './dbWrite';
import { nowIso } from './ids';
import {
  createSimpleMasterApi,
  iconInputSchema,
  nameInputSchema,
  type MasterListOpts,
  type SimpleMasterWithIcon,
} from './simpleMasters';

export type PaymentMode = SimpleMasterWithIcon;

export const paymentModeInputSchema = z.object({
  name: nameInputSchema(40),
  /** Single emoji / short glyph (same as Accounts). */
  icon: iconInputSchema(),
});

export type PaymentModeInput = z.input<typeof paymentModeInputSchema>;

const api = createSimpleMasterApi<PaymentMode>({
  table: 'payment_modes',
  hasIcon: true,
  mapRow: (row) => ({
    id: row.id,
    userId: row.user_id,
    name: row.name,
    accountId: row.account_id,
    icon: row.icon ?? null,
    sortOrder: row.sort_order,
  }),
  uniqueNameMessage: 'A payment mode with this name already exists.',
  notFoundMessage: 'Payment mode not found.',
  notSavedMessage: 'Payment mode was not saved. Please try again.',
  notUpdatedMessage: 'Payment mode was not updated. Please try again.',
});

export const listPaymentModes = api.list;
export const getPaymentMode = api.get;
export const reorderPaymentModes = api.reorder;
export const sortPaymentModesAlphabetically = api.sortAlphabetically;

export async function createPaymentMode(
  db: AppDatabase,
  userId: string,
  input: PaymentModeInput,
  opts?: { accountId?: string | null },
): Promise<PaymentMode> {
  const parsed = paymentModeInputSchema.parse(input);
  return api.create(db, userId, parsed, opts);
}

export async function updatePaymentMode(
  db: AppDatabase,
  userId: string,
  id: string,
  input: PaymentModeInput,
): Promise<PaymentMode> {
  const parsed = paymentModeInputSchema.parse(input);
  return api.update(db, userId, id, parsed);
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

export type { MasterListOpts, SortDirection };
