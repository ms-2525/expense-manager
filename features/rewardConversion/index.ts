/**
 * Reward point conversion — discardable feature.
 * See ./README.md. Exports config + domain + storage only; UI is imported
 * by screens from `features/rewardConversion/ui/*` (keeps RN out of storage
 * hosts). Route hrefs live in `./routes` for the ring / redirect hosts.
 */

export { REWARD_CONVERSION_ENABLED } from './config';
export { resolveRewardPointValuePaise } from './domain/resolveValue';
export { cashbackPillLabel, cashbackWellLabel } from './domain/format';
export {
  cashbackByRateSubtitle,
  cashbackRatesCellSublabel,
  sameCashbackRatePair,
  type RewardConversionReportPair,
} from './domain/reportKeys';
export {
  primaryAccountIdForRewardStamp,
  type RewardStampSource,
} from './domain/primaryAccount';
export {
  parseRewardPointValueInput,
  REWARD_POINT_VALUE_PAISE_DEFAULT,
  REWARD_POINT_VALUE_PAISE_MAX,
  REWARD_POINT_VALUE_PAISE_MIN,
  type RewardPointValueParseResult,
} from './domain/parseInput';
export {
  filterRewardConversionAccounts,
  groupRewardConversionAccounts,
  REWARD_CONVERSION_UNGROUPED_KEY,
  type RewardConversionAccountLike,
} from './domain/listAccounts';
export {
  cashbackTxnMatchesApply,
  type RewardApplyCandidate,
} from './domain/applyPredicate';
export {
  readAccountRewardPointValue,
  rewardPointValuePaiseSchema,
  updateAccountRewardPointValue,
} from './storage/accountValue';
export {
  applyRewardPointValueToExisting,
  countCashbackTxnsForAccount,
} from './storage/apply';
export { stampedRewardPointValuePaise } from './storage/stamp';
