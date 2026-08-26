/**
 * Cards hub source cycle — one tap advances All → Accounts → Trackers → All.
 */

export const BILL_TRACKER_SOURCE_FILTERS = [
  'all',
  'accounts',
  'trackers',
] as const;

export type BillTrackerSourceFilter =
  (typeof BILL_TRACKER_SOURCE_FILTERS)[number];

export const BILL_TRACKER_SOURCE_LABEL: Record<BillTrackerSourceFilter, string> =
  {
    all: 'All',
    accounts: 'Accounts',
    trackers: 'Trackers',
  };

export function isBillTrackerSourceFilter(
  value: string,
): value is BillTrackerSourceFilter {
  return (
    value === 'all' || value === 'accounts' || value === 'trackers'
  );
}

export function cycleBillTrackerSourceFilter(
  current: BillTrackerSourceFilter,
): BillTrackerSourceFilter {
  const i = BILL_TRACKER_SOURCE_FILTERS.indexOf(current);
  const next = i < 0 ? 0 : (i + 1) % BILL_TRACKER_SOURCE_FILTERS.length;
  return BILL_TRACKER_SOURCE_FILTERS[next];
}
