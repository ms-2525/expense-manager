/**
 * Pace matrix under a wayfinder: this grain plus strictly smaller boxes.
 * Budget = allowed average (this-grain row = typed fill).
 * Spent = counted shared over elapsed (today included).
 * Safe = remaining shared over remaining (today included).
 * Integer paise only. Does not change stored fill (not prorate-on-write).
 */

import { customRangeDayCount, parseIsoDate } from '@/domain/dates';

import { formatBudgetGrainLabel } from './box';
import {
  type BudgetGrain,
  type BudgetPaceGrain,
  type BudgetPaceRow,
} from './types';

export type { BudgetPaceGrain, BudgetPaceRow };

function maxIso(a: string, b: string): string {
  return a >= b ? a : b;
}

function minIso(a: string, b: string): string {
  return a <= b ? a : b;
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

function elapsedEndIso(
  todayIso: string,
  clipStartIso: string,
  clipEndIso: string,
): string | null {
  if (todayIso < clipStartIso) return null;
  return minIso(todayIso, clipEndIso);
}

function shareForGrain(
  grain: BudgetGrain,
  total: number,
  days: number,
  months: number,
  thisUnits: number,
): number {
  if (grain === 'month') return shareMinor(total, 1, months);
  if (grain === 'week') return shareMinor(total, 7, days);
  if (grain === 'day') return shareMinor(total, 1, days);
  return shareMinor(total, 1, thisUnits);
}

function pluralCount(n: number, one: string, many: string): string {
  return n === 1 ? `(${n} ${one})` : `(${n} ${many})`;
}

/** Caption under a pace cell: the count used to share that column. */
export function budgetPaceDivisorCaption(
  grain: BudgetGrain,
  days: number,
  months: number,
  thisUnits: number,
): string {
  if (grain === 'day') {
    if (days < 1) return '';
    return pluralCount(days, 'day', 'days');
  }
  if (grain === 'week') {
    if (days < 1) return '';
    if (days < 7) return pluralCount(days, 'day', 'days');
    return pluralCount(Math.floor(days / 7), 'week', 'weeks');
  }
  if (grain === 'month') {
    if (months < 1) return '';
    return pluralCount(months, 'month', 'months');
  }
  if (thisUnits < 1) return '';
  if (grain === 'quarter') return pluralCount(thisUnits, 'quarter', 'quarters');
  if (grain === 'half-year') {
    return thisUnits === 1 ? '(1 half-year)' : `(${thisUnits} half-years)`;
  }
  return pluralCount(thisUnits, 'year', 'years');
}

export function budgetPaceRows(args: {
  grain: BudgetGrain;
  active: boolean;
  fillAmountMinor: number;
  remainingMinor: number;
  countedSpentMinor: number;
  clipStartIso: string | null;
  clipEndIso: string | null;
  todayIso: string;
}): BudgetPaceRow[] {
  if (!args.active || args.clipStartIso == null || args.clipEndIso == null) {
    return [];
  }
  const rowGrains: readonly BudgetGrain[] = [
    ...budgetPaceChildGrains(args.grain),
    args.grain,
  ];
  const days = customRangeDayCount(args.clipStartIso, args.clipEndIso);
  const months = calendarMonthCount(args.clipStartIso, args.clipEndIso);
  const elapsedEnd = elapsedEndIso(
    args.todayIso,
    args.clipStartIso,
    args.clipEndIso,
  );
  const elapsedDays = elapsedEnd
    ? customRangeDayCount(args.clipStartIso, elapsedEnd)
    : 0;
  const elapsedMonths = elapsedEnd
    ? calendarMonthCount(args.clipStartIso, elapsedEnd)
    : 0;
  const remainStart = remainingStartIso(
    args.todayIso,
    args.clipStartIso,
    args.clipEndIso,
  );
  const remaining = Math.max(0, args.remainingMinor);
  const counted = Math.max(0, args.countedSpentMinor);
  const remainingDays = remainStart
    ? customRangeDayCount(remainStart, args.clipEndIso)
    : 0;
  const remainingMonths = remainStart
    ? calendarMonthCount(remainStart, args.clipEndIso)
    : 0;
  const thisElapsed = elapsedEnd ? 1 : 0;
  const thisRemain = remainStart ? 1 : 0;

  return rowGrains.map((grain) => {
    const isThisGrain = grain === args.grain;
    return {
      grain,
      label: formatBudgetGrainLabel(grain),
      budgetMinor: isThisGrain
        ? args.fillAmountMinor
        : shareForGrain(grain, args.fillAmountMinor, days, months, 1),
      spentMinor: shareForGrain(
        grain,
        counted,
        elapsedDays,
        elapsedMonths,
        thisElapsed,
      ),
      safeMinor: shareForGrain(
        grain,
        remaining,
        remainingDays,
        remainingMonths,
        thisRemain,
      ),
      budgetDivisor: budgetPaceDivisorCaption(grain, days, months, 1),
      spentDivisor: budgetPaceDivisorCaption(
        grain,
        elapsedDays,
        elapsedMonths,
        thisElapsed,
      ),
      safeDivisor: budgetPaceDivisorCaption(
        grain,
        remainingDays,
        remainingMonths,
        thisRemain,
      ),
    };
  });
}
