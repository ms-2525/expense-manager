/**
 * Cashback cap rules — discardable feature (`features/cashbackCap`).
 * Pure types; no SQLite / React.
 */

export const CASHBACK_CAP_PERIOD_KINDS = [
  'statement_month',
  'statement_quarter',
  'statement_half',
  'statement_year',
  'calendar_month',
  'calendar_quarter',
  'calendar_half',
  'calendar_year',
  'fy_quarter',
  'fy_half',
] as const;

export type CashbackCapPeriodKind = (typeof CASHBACK_CAP_PERIOD_KINDS)[number];

export type CashbackCapRule = {
  id: string;
  userId: string;
  accountId: string;
  periodKind: CashbackCapPeriodKind;
  capMinor: number;
  percentBps: readonly number[];
  sortOrder: number;
};

export type CashbackCapPeriodOverride = {
  ruleId: string;
  periodStartIso: string;
  /** `null` = use auto reversal; set = user edit. */
  reversalOverrideMinor: number | null;
};

/** Signed cashback line for cap math (already computed from txn). */
export type CashbackCapLine = {
  accountId: string;
  transactionDate: string;
  /** `null` = no rate on txn. */
  percentBp: number | null;
  cashbackMinor: number;
};

export type CashbackCapPeriodWindow = {
  startIso: string;
  endIso: string;
};

export const CASHBACK_CAP_SLICE_KINDS = ['before', 'window', 'after'] as const;

export type CashbackCapSliceKind = (typeof CASHBACK_CAP_SLICE_KINDS)[number];

/**
 * Cap-period days relative to the Analysis/Cards filter window.
 * `before` / `after` are omitted when that slice has no days.
 * `window` is labeled **Current Period** in UI. ₹0 is a real row when
 * the slice has days.
 */
export type CashbackCapBucketSlice = {
  kind: CashbackCapSliceKind;
  startIso: string;
  endIso: string;
  rawMinor: number;
  reversalMinor: number;
  netMinor: number;
};

export type CashbackCapBucket = {
  ruleId: string;
  accountId: string;
  periodKind: CashbackCapPeriodKind;
  periodStartIso: string;
  periodEndIso: string;
  percentBps: readonly number[];
  capMinor: number;
  rawMinor: number;
  reversalMinor: number;
  netMinor: number;
  txnCount: number;
  slices: readonly CashbackCapBucketSlice[];
};

export type CashbackCapApplyResult = {
  /**
   * Filter-window total: uncapped lines in the window + FIFO slice of each
   * intersecting cap period (earlier dates in the period keep the cap first).
   * Bucket `raw/reversal/net` stay full-period.
   */
  netTotalMinor: number;
  uncappedMinor: number;
  buckets: CashbackCapBucket[];
};
