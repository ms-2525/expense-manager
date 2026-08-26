/**
 * Smaller-box pace under a wayfinder: Budget limit (fill ÷ box),
 * spent in the current nested window, Safe (remaining ÷ days left).
 * Integer paise only. Does not change stored fill (not prorate-on-write).
 */

import { endOfWeek, startOfWeek } from 'date-fns';

import {
  customRangeDayCount,
  inclusiveRangeForYearMonth,
  isoDateInInclusiveRange,
  isoToLocalDate,
  localDateToIso,
  parseIsoDate,
} from '@/domain/dates';

import { formatBudgetGrainLabel } from './box';
import {
  BUDGET_PACE_GRAINS,
  type BudgetGrain,
  type BudgetPaceGrain,
  type BudgetPaceRow,
} from './types';

export { BUDGET_PACE_GRAINS, type BudgetPaceGrain, type BudgetPaceRow };

export type BudgetPaceRange = {
  startIso: string;
  endIso: string;
};

function maxIso(a: string, b: string): string {
  return a >= b ? a : b;
}

function minIso(a: string, b: string): string {
  return a <= b ? a : b;
}

function clipInclusiveRange(
  startIso: string,
  endIso: string,
  clipStartIso: string,
  clipEndIso: string,
): BudgetPaceRange | null {
  const start = maxIso(startIso, clipStartIso);
  const end = minIso(endIso, clipEndIso);
  if (start > end) return null;
  return { startIso: start, endIso: end };
}

export function budgetPaceChildGrains(
  grain: BudgetGrain,
): readonly BudgetPaceGrain[] {
  if (grain === 'day') return [];
  if (grain === 'week') return ['day'];
  if (grain === 'month') return ['day', 'week'];
  return ['day', 'week', 'month'];
}

export function calendarMonthCount(startIso: string, endIso: string): number {
  if (startIso > endIso) return 0;
  const start = parseIsoDate(startIso);
  const end = parseIsoDate(endIso);
  return (end.year - start.year) * 12 + (end.month - start.month) + 1;
}

/** Monday–Sunday week containing `todayIso` (same week rule as Budget boxes). */
export function nestedPaceRange(
  grain: BudgetPaceGrain,
  todayIso: string,
  clipStartIso: string,
  clipEndIso: string,
): BudgetPaceRange | null {
  if (grain === 'day') {
    return clipInclusiveRange(todayIso, todayIso, clipStartIso, clipEndIso);
  }
  if (grain === 'week') {
    const today = isoToLocalDate(todayIso);
    return clipInclusiveRange(
      localDateToIso(startOfWeek(today, { weekStartsOn: 1 })),
      localDateToIso(endOfWeek(today, { weekStartsOn: 1 })),
      clipStartIso,
      clipEndIso,
    );
  }
  const month = inclusiveRangeForYearMonth(todayIso.slice(0, 7));
  if (!month) return null;
  return clipInclusiveRange(
    month.startIso,
    month.endIso,
    clipStartIso,
    clipEndIso,
  );
}

function shareMinor(total: number, numerator: number, denominator: number): number {
  if (total <= 0 || denominator < 1) return 0;
  return Math.min(total, Math.floor((total * numerator) / denominator));
}

function remainingStartIso(
  todayIso: string,
  clipStartIso: string,
  clipEndIso: string,
): string | null {
  if (todayIso > clipEndIso) return null;
  return maxIso(todayIso, clipStartIso);
}

export function budgetPaceRows(args: {
  grain: BudgetGrain;
  active: boolean;
  fillAmountMinor: number;
  remainingMinor: number;
  clipStartIso: string | null;
  clipEndIso: string | null;
  todayIso: string;
  nestedSpentMinor: Readonly<Record<BudgetPaceGrain, number>>;
}): BudgetPaceRow[] {
  const children = budgetPaceChildGrains(args.grain);
  if (
    !args.active ||
    children.length === 0 ||
    args.clipStartIso == null ||
    args.clipEndIso == null
  ) {
    return [];
  }
  const days = customRangeDayCount(args.clipStartIso, args.clipEndIso);
  const months = calendarMonthCount(args.clipStartIso, args.clipEndIso);
  const remainStart = remainingStartIso(
    args.todayIso,
    args.clipStartIso,
    args.clipEndIso,
  );
  const remaining = Math.max(0, args.remainingMinor);
  const remainingDays = remainStart
    ? customRangeDayCount(remainStart, args.clipEndIso)
    : 0;
  const remainingMonths = remainStart
    ? calendarMonthCount(remainStart, args.clipEndIso)
    : 0;

  return children.map((grain) => {
    const numerator = grain === 'week' ? 7 : 1;
    const budgetDen = grain === 'month' ? months : days;
    const safeDen = grain === 'month' ? remainingMonths : remainingDays;
    const safeNum = grain === 'week' ? 7 : 1;
    return {
      grain,
      label: formatBudgetGrainLabel(grain),
      budgetMinor: shareMinor(
        args.fillAmountMinor,
        grain === 'month' ? 1 : numerator,
        budgetDen,
      ),
      spentMinor: args.nestedSpentMinor[grain] ?? 0,
      safeMinor: shareMinor(remaining, safeNum, safeDen),
    };
  });
}

export function emptyNestedSpentMinor(): Record<BudgetPaceGrain, number> {
  return { day: 0, week: 0, month: 0 };
}

export function addNestedSpentIfInRange(
  nested: Record<BudgetPaceGrain, number>,
  transactionDate: string,
  amountMinor: number,
  todayIso: string,
  clipStartIso: string,
  clipEndIso: string,
): void {
  if (!isoDateInInclusiveRange(transactionDate, clipStartIso, clipEndIso)) {
    return;
  }
  for (const grain of BUDGET_PACE_GRAINS) {
    const range = nestedPaceRange(grain, todayIso, clipStartIso, clipEndIso);
    if (!range) continue;
    if (!isoDateInInclusiveRange(transactionDate, range.startIso, range.endIso)) {
      continue;
    }
    nested[grain] += amountMinor;
  }
}
