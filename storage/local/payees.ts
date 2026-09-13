/**
 * Payees / payers storage (PRD §12.5, §27.10).
 * CRUD / reorder / A→Z via shared simple-master path; icon normalize at write (04a).
 * Scope: Global by default; pass accountId for Account-wise (ticket 06).
 */

import { z } from 'zod';

import type { SortDirection } from '@/domain/listOrder';
import {
  assertPayeeNameAvailable,
  deletePayeeAliases,
} from '@/features/smsPayeeAliases/storage/store';
import { clearSmsMappingPayeeRefs } from '@/features/smsMappings/storage/store';

import { runDbWrite, withDbTransaction, type AppDatabase } from './dbWrite';
import { nowIso } from './ids';
import {
  createSimpleMasterApi,
  iconInputSchema,
  nameInputSchema,
  type MasterListOpts,
  type SimpleMasterWithIcon,
} from './simpleMasters';

export type Payee = SimpleMasterWithIcon;

export const payeeInputSchema = z.object({
  name: nameInputSchema(80),
  icon: iconInputSchema(),
});

export type PayeeInput = z.input<typeof payeeInputSchema>;

const api = createSimpleMasterApi<Payee>({
  table: 'payees',
  hasIcon: true,
  mapRow: (row) => ({
    id: row.id,
    userId: row.user_id,
    name: row.name,
    accountId: row.account_id,
    icon: row.icon ?? null,
    sortOrder: row.sort_order,
  }),
  uniqueNameMessage: 'A payee with this name already exists.',
  notFoundMessage: 'Payee not found.',
  notSavedMessage: 'Payee was not saved. Please try again.',
  notUpdatedMessage: 'Payee was not updated. Please try again.',
});

export const listPayees = api.list;
export const getPayee = api.get;
export const reorderPayees = api.reorder;
export const sortPayeesAlphabetically = api.sortAlphabetically;

export async function createPayee(
  db: AppDatabase,
  userId: string,
  input: PayeeInput,
  opts?: { accountId?: string | null },
): Promise<Payee> {
  const parsed = payeeInputSchema.parse(input);
  await assertPayeeNameAvailable(db, userId, parsed.name, {
    accountId: opts?.accountId ?? null,
  });
  return api.create(db, userId, parsed, opts);
}

export async function updatePayee(
  db: AppDatabase,
  userId: string,
  id: string,
  input: PayeeInput,
): Promise<Payee> {
  const parsed = payeeInputSchema.parse(input);
  const existing = await getPayee(db, userId, id);
  if (!existing) throw new Error('Payee not found.');
  await assertPayeeNameAvailable(db, userId, parsed.name, {
    accountId: existing.accountId,
    excludePayeeId: id,
  });
  return api.update(db, userId, id, parsed);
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
      await clearSmsMappingPayeeRefs(db, userId, id);
      // Explicit even though payee_id has ON DELETE CASCADE — FK
      // enforcement is per connection.
      await deletePayeeAliases(db, userId, id);
      await db.runAsync(
        `DELETE FROM payees WHERE user_id = ? AND id = ?`,
        userId,
        id,
      );
    });
  });
}

export type { MasterListOpts, SortDirection };
