export {
  CASHBACK_CAP_PERIOD_KINDS,
  CASHBACK_CAP_SLICE_KINDS,
  type CashbackCapApplyResult,
  type CashbackCapBucket,
  type CashbackCapBucketSlice,
  type CashbackCapLine,
  type CashbackCapPeriodKind,
  type CashbackCapPeriodOverride,
  type CashbackCapPeriodWindow,
  type CashbackCapRule,
  type CashbackCapSliceKind,
} from './types';

export {
  autoReversalMinor,
  effectiveReversalMinor,
  fifoWindowNetMinor,
  netCashbackMinor,
} from './reversal';

export {
  capCoverageSpan,
  capPeriodWindowForDate,
  isCashbackCapPeriodKind,
  listCapPeriodsIntersectingRange,
} from './periodWindow';

export { applyCashbackCaps, sumCashbackCapLines } from './apply';
export { cashbackCapPeriodSlices } from './slices';

export {
  CASHBACK_CAP_PERIOD_ANCHORS,
  cashbackCapPeriodAnchorOptions,
  cashbackCapPeriodMonthOptions,
  decodeCashbackCapPeriodKind,
  encodeCashbackCapPeriodKind,
  formatCashbackCapPeriodAnchor,
  formatCashbackCapPeriodKindLabel,
  formatCashbackCapPeriodParts,
  snapCashbackCapPeriodMonths,
  validCashbackCapPeriodMonths,
  type CashbackCapPeriodAnchor,
} from './periodKindParts';

export { cashbackCapRateOptionsForAccount } from './rateOptions';
export type { CashbackCapRateOption } from './rateOptions';
