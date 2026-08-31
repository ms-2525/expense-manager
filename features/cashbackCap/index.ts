/**
 * Cashback cap rules — discardable feature.
 * See ./README.md
 */

export {
  CASHBACK_CAP_PERIOD_KINDS,
  applyCashbackCaps,
  autoReversalMinor,
  capCoverageSpan,
  capPeriodWindowForDate,
  cashbackCapPeriodSlices,
  CASHBACK_CAP_SLICE_KINDS,
  effectiveReversalMinor,
  fifoWindowNetMinor,
  isCashbackCapPeriodKind,
  listCapPeriodsIntersectingRange,
  netCashbackMinor,
  sumCashbackCapLines,
  type CashbackCapApplyResult,
  type CashbackCapBucket,
  type CashbackCapBucketSlice,
  type CashbackCapSliceKind,
  type CashbackCapLine,
  type CashbackCapPeriodKind,
  type CashbackCapPeriodOverride,
  type CashbackCapPeriodWindow,
  type CashbackCapRule,
} from './domain';

export {
  getCashbackCapCreateStatements,
  CASHBACK_CAP_TABLES,
} from './storage/tables';

export {
  CashbackCapRuleError,
  countCashbackCapRules,
  createCashbackCapRule,
  deleteCashbackCapRule,
  deleteAllCashbackCapRulesForUser,
  listCashbackCapPeriodOverrides,
  listCashbackCapRules,
  listCashbackCapRulesForAccount,
  updateCashbackCapRule,
  upsertCashbackCapPeriodOverride,
  type CashbackCapRuleWriteInput,
} from './storage/store';

export { applyCashbackCapsToCreditCardStatus } from './host/creditCardStatus';
export { loadAndApplyCashbackCapsToCreditCardStatus } from './host/loadCreditCardStatus';
