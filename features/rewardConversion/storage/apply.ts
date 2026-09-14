/**
 * Apply to existing cashback — count + one-write restamp for one account.
 *
 * There is no `transactions.account_id`: the primary account matches
 * `listAnalysisLines` (expense → outflow, income → inflow); transfers are
 * skipped. `cashback_rate_set = 1` includes 0% and excludes blank %.
 * Recurring templates store no value and are never touched.
 *
 * Count SELECT and restamp UPDATE share the same WHERE (no extra filters).
 * One `runDbWrite` + `withDbTransaction`; existing paint caches only.
 */

import { nowIso } from '@/storage/local/ids';
import { invalidatePaintsForAccounts } from '@/storage/local/paintInvalidation';
import {
  runDbWrite,
  withDbTransaction,
  type AppDatabase,
} from '@/storage/local/dbWrite';

import { rewardPointValuePaiseSchema } from './accountValue';

/** Single WHERE shared by the count SELECT and the restamp UPDATE. */
const CASHBACK_TXNS_ON_ACCOUNT_WHERE = `user_id = ?
   AND cashback_rate_set = 1
   AND (
     (type = 'expense' AND outflow_account_id = ?)
     OR (type = 'income' AND inflow_account_id = ?)
   )`;

/** Transactions Apply to existing would restamp on this account. */
export async function countCashbackTxnsForAccount(
  db: AppDatabase,
  userId: string,
  accountId: string,
): Promise<number> {
  const row = await db.getFirstAsync<{ c: number }>(
    `SELECT COUNT(*) AS c
       FROM transactions
      WHERE ${CASHBACK_TXNS_ON_ACCOUNT_WHERE}`,
    userId,
    accountId,
    accountId,
  );
  return row?.c ?? 0;
}

/**
 * Save the account value and restamp every cashback-% transaction on it
 * (0% included) in one transaction. Returns the parsed paise.
 */
export async function applyRewardPointValueToExisting(
  db: AppDatabase,
  userId: string,
  accountId: string,
  paise: number,
): Promise<number> {
  const parsed = rewardPointValuePaiseSchema.safeParse(paise);
  if (!parsed.success) {
    throw new Error('Reward point value must be between 0.01 and 1,000.00.');
  }

  await runDbWrite(async () => {
    await withDbTransaction(db, async () => {
      const now = nowIso();
      const accountResult = await db.runAsync(
        `UPDATE accounts
            SET reward_point_value_paise = ?, updated_at = ?
          WHERE id = ? AND user_id = ?`,
        parsed.data,
        now,
        accountId,
        userId,
      );
      if (accountResult.changes === 0) {
        throw new Error('Account was not updated. Please try again.');
      }

      // Each row keeps its own cashback % — only the point value changes.
      // Zero rows is fine: the count may have changed since the warning.
      await db.runAsync(
        `UPDATE transactions
            SET reward_point_value_paise = ?, updated_at = ?
          WHERE ${CASHBACK_TXNS_ON_ACCOUNT_WHERE}`,
        parsed.data,
        now,
        userId,
        accountId,
        accountId,
      );
    });
  });

  // Home / ledger / cards paints embed Account + txn rows — same rule as
  // core account writes (no second cache).
  invalidatePaintsForAccounts(userId, [accountId], 'accounts');

  return parsed.data;
}
