/**
 * Pure list rules for the Reward conversion screen.
 * Global = every live account; Account-wise = live accounts that have at
 * least one scoped cashback rate. Archived accounts never appear.
 */

import {
  groupAccountsByTypeOrder,
  type AccountTypeGroup,
  type OrderedAccountType,
} from '@/domain/accounts';
import type { MasterScope } from '@/domain/masters';

/** Synthetic group key when "Group accounts by type" is off. */
export const REWARD_CONVERSION_UNGROUPED_KEY = '__all__';

export type RewardConversionAccountLike = {
  id: string;
  isArchived: boolean;
};

/** Live accounts for the active cashback master scope. */
export function filterRewardConversionAccounts<
  T extends RewardConversionAccountLike,
>(
  accounts: readonly T[],
  opts: { scope: MasterScope; scopedAccountIds: ReadonlySet<string> },
): T[] {
  return accounts.filter(
    (account) =>
      !account.isArchived &&
      (opts.scope === 'global' || opts.scopedAccountIds.has(account.id)),
  );
}

/**
 * One synthetic ungrouped section, or the shared `groupAccountsByTypeOrder`
 * sections when "Group accounts by type" is on.
 */
export function groupRewardConversionAccounts<
  T extends { type: string | null },
>(
  accounts: readonly T[],
  typeOrder: readonly OrderedAccountType[],
  groupByType: boolean,
): AccountTypeGroup<T>[] {
  if (!groupByType) {
    return [
      {
        key: REWARD_CONVERSION_UNGROUPED_KEY,
        label: '',
        items: [...accounts],
      },
    ];
  }
  return groupAccountsByTypeOrder(accounts, typeOrder);
}
