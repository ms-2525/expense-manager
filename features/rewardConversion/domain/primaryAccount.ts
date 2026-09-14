/**
 * Primary account for reward stamping — same columns `listAnalysisLines`
 * uses (there is no `transactions.account_id`):
 *   expense → outflow_account_id
 *   income  → inflow_account_id
 *   transfer → none (transfers cannot carry cashback)
 */

import type { TransactionType } from '@/domain/transactions';

export type RewardStampSource = {
  type: TransactionType;
  outflowAccountId: string | null;
  inflowAccountId: string | null;
};

export function primaryAccountIdForRewardStamp(
  tx: RewardStampSource,
): string | null {
  if (tx.type === 'income') return tx.inflowAccountId;
  if (tx.type === 'expense') return tx.outflowAccountId;
  return null;
}
