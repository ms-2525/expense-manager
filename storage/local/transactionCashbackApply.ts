/**
 * Bulk Cashback % write — same field as Edit (`cashback_percent_bp`), one paint invalidation.
 * Transfers never receive a rate. Do not loop `updateTransaction` (full-row rewrite).
 */

import { z } from 'zod';

import { transactionTouchesArchivedAccount } from '@/domain/accounts';
import { CASHBACK_PERCENT_BP_MAX } from '@/domain/money';
import { cashbackApplyAcceptsType } from '@/domain/transactions';
import {
  primaryAccountIdForRewardStamp,
  stampedRewardPointValuePaise,
} from '@/features/rewardConversion';

import { getAccount } from './accounts';
import type { AppDatabase } from './db';
import { runDbWrite, withDbTransaction } from './dbWrite';
import { nowIso } from './ids';
import { invalidatePaintsForAccounts } from './paintInvalidation';
import { getTransaction } from './transactionCrud';

const bulkCashbackInputSchema = z.object({
  percentBp: z.number().int().min(1).max(CASHBACK_PERCENT_BP_MAX),
  transactionIds: z.array(z.string().min(1)).min(1),
});

export async function updateTransactionsCashbackPercentBp(
  db: AppDatabase,
  userId: string,
  transactionIds: readonly string[],
  percentBp: number,
): Promise<{ updatedCount: number }> {
  const parsed = bulkCashbackInputSchema.parse({
    percentBp,
    transactionIds: [...transactionIds],
  });
  const ids = [...new Set(parsed.transactionIds)];

  const existing = await Promise.all(
    ids.map((id) => getTransaction(db, userId, id)),
  );
  const writableRows: Array<{ id: string; primaryAccountId: string | null }> =
    [];
  const accountIds: Array<string | null> = [];
  for (let i = 0; i < ids.length; i += 1) {
    const row = existing[i];
    if (!row) {
      throw new Error('Transaction not found.');
    }
    if (!cashbackApplyAcceptsType(row.type)) {
      throw new Error('Transfers cannot have a cashback %.');
    }
    const outflow = row.outflowAccountId
      ? await getAccount(db, userId, row.outflowAccountId)
      : null;
    const inflow = row.inflowAccountId
      ? await getAccount(db, userId, row.inflowAccountId)
      : null;
    if (
      transactionTouchesArchivedAccount(
        outflow?.isArchived === true,
        inflow?.isArchived === true,
      )
    ) {
      continue;
    }
    writableRows.push({
      id: row.id,
      primaryAccountId: primaryAccountIdForRewardStamp(row),
    });
    accountIds.push(row.outflowAccountId, row.inflowAccountId);
  }

  if (writableRows.length === 0) {
    return { updatedCount: 0 };
  }

  const now = nowIso();
  await runDbWrite(async () => {
    await withDbTransaction(db, async () => {
      for (const row of writableRows) {
        // Bulk apply stamps the account’s current value while writing the %.
        const rewardPointValuePaise = await stampedRewardPointValuePaise(
          db,
          userId,
          row.primaryAccountId,
        );
        const result = await db.runAsync(
          `UPDATE transactions
           SET cashback_percent_bp = ?, cashback_rate_set = 1, reward_point_value_paise = ?, updated_at = ?
           WHERE id = ? AND user_id = ? AND type != 'transfer'`,
          parsed.percentBp,
          rewardPointValuePaise,
          now,
          row.id,
          userId,
        );
        if (result.changes === 0) {
          throw new Error('Transaction not found.');
        }
      }
    });
  });

  invalidatePaintsForAccounts(userId, accountIds);
  return { updatedCount: writableRows.length };
}
