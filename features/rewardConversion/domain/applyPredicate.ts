/**
 * Pure Apply-to-existing rule — executable mirror of the SQL WHERE in
 * `../storage/apply.ts`:
 *   cashback % set (`cashback_rate_set = 1`, 0% included)
 *   primary account matches (expense → outflow, income → inflow)
 *   transfers skipped (they cannot carry a cashback %)
 *
 * The count SELECT and the restamp UPDATE share that single WHERE clause;
 * this predicate pins include / exclude in tests without a database.
 */

import {
  primaryAccountIdForRewardStamp,
  type RewardStampSource,
} from './primaryAccount';

export type RewardApplyCandidate = RewardStampSource & {
  /** `cashback_rate_set = 1` — a % was chosen; 0% is still a chosen rate. */
  cashbackRateSet: boolean;
};

/** True when Apply to existing would restamp this transaction. */
export function cashbackTxnMatchesApply(
  tx: RewardApplyCandidate,
  accountId: string,
): boolean {
  return (
    tx.cashbackRateSet &&
    primaryAccountIdForRewardStamp(tx) === accountId
  );
}
