/**
 * Cards header cycle chip: label + count badge.
 * Counts are hub totals (including archived cards), not the Paid slice.
 * Trackers uses Intelligence purple; All / Accounts stay the default blue.
 */

import type { FilterChipTone } from '@/ui/components/FilterChipStrip';

import {
  BILL_TRACKER_SOURCE_LABEL,
  type BillTrackerSourceFilter,
} from '../domain';

export function billTrackerSourceCount(
  key: BillTrackerSourceFilter,
  accountCount: number,
  trackerCount: number,
): number {
  if (key === 'accounts') return accountCount;
  if (key === 'trackers') return trackerCount;
  return accountCount + trackerCount;
}

export function billTrackerSourceCycleTone(
  key: BillTrackerSourceFilter,
): FilterChipTone {
  return key === 'trackers' ? 'purple' : 'blue';
}

export function billTrackerSourceCyclePaint(
  key: BillTrackerSourceFilter,
  accountCount: number,
  trackerCount: number,
): {
  label: string;
  count: number;
  accessibilityLabel: string;
  tone: FilterChipTone;
} {
  const label = BILL_TRACKER_SOURCE_LABEL[key];
  const count = billTrackerSourceCount(key, accountCount, trackerCount);
  return {
    label,
    count,
    accessibilityLabel: `${label}, ${count}. Cycles All, Accounts, Trackers.`,
    tone: billTrackerSourceCycleTone(key),
  };
}
