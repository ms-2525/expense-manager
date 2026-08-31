/**
 * Resolve cap-rule period windows (statement / calendar / FY).
 */

import {
  endOfMonth,
  endOfYear,
  startOfMonth,
  startOfYear,
} from 'date-fns';

import {
  fyChunkIndex,
  fyChunkRange,
  type FyChunkMonths,
} from '@/domain/dates/fyChunk';
import {
  parseIsoDate,
  partsToIso,
  isoToLocalDate,
  localDateToIso,
} from '@/domain/dates/calendarDate';
import {
  addCalendarDaysIso,
  statementCloseParts,
} from '@/domain/dates/paymentGrace';
import {
  previousStatementCloseIso,
  statementCycleWindowForDate,
} from '@/domain/dates/statementWindows';

import {
  CASHBACK_CAP_PERIOD_KINDS,
  type CashbackCapPeriodKind,
  type CashbackCapPeriodWindow,
} from './types';

const MAX_PERIOD_WALK = 600;

function closeIsoInMonth(
  year: number,
  month: number,
  billingCycleDay: number,
): string {
  return partsToIso(statementCloseParts(year, month, billingCycleDay));
}

function addMonthsParts(
  year: number,
  month: number,
  deltaMonths: number,
): { year: number; month: number } {
  const d = new Date(year, month - 1 + deltaMonths, 1);
  return { year: d.getFullYear(), month: d.getMonth() + 1 };
}

function statementCloseForDate(
  dateIso: string,
  billingCycleDay: number,
): string {
  const { year, month } = parseIsoDate(dateIso);
  let closeIso = closeIsoInMonth(year, month, billingCycleDay);
  if (dateIso > closeIso) {
    const next = addMonthsParts(year, month, 1);
    closeIso = closeIsoInMonth(next.year, next.month, billingCycleDay);
  }
  return closeIso;
}

function statementMonthWindow(
  dateIso: string,
  billingCycleDay: number,
): CashbackCapPeriodWindow {
  return statementCycleWindowForDate(dateIso, billingCycleDay);
}

/**
 * Non-overlapping groups of N statement cycles, aligned so the group’s
 * last close month is a multiple of N (Mar/Jun/Sep/Dec for 3, Jun/Dec for 6,
 * Dec for 12). Rolling “last N cycles from this txn” would overlap and
 * split one cap across two buckets.
 */
function statementAlignedMultiCycleWindow(
  dateIso: string,
  billingCycleDay: number,
  cycleCount: number,
): CashbackCapPeriodWindow {
  if (cycleCount <= 1) {
    return statementMonthWindow(dateIso, billingCycleDay);
  }
  const closeIso = statementCloseForDate(dateIso, billingCycleDay);
  const closeParts = parseIsoDate(closeIso);
  const posInGroup = (closeParts.month - 1) % cycleCount;
  const endParts = addMonthsParts(
    closeParts.year,
    closeParts.month,
    cycleCount - 1 - posInGroup,
  );
  const endClose = closeIsoInMonth(
    endParts.year,
    endParts.month,
    billingCycleDay,
  );
  let firstClose = endClose;
  for (let i = 0; i < cycleCount - 1; i++) {
    firstClose = previousStatementCloseIso(firstClose, billingCycleDay);
  }
  const prevBeforeFirst = previousStatementCloseIso(firstClose, billingCycleDay);
  return {
    startIso: addCalendarDaysIso(prevBeforeFirst, 1),
    endIso: endClose,
  };
}

function calendarMonthWindow(dateIso: string): CashbackCapPeriodWindow {
  const d = isoToLocalDate(dateIso);
  return {
    startIso: localDateToIso(startOfMonth(d)),
    endIso: localDateToIso(endOfMonth(d)),
  };
}

function calendarQuarterWindow(dateIso: string): CashbackCapPeriodWindow {
  const { year, month } = parseIsoDate(dateIso);
  const qStartMonth = Math.floor((month - 1) / 3) * 3 + 1;
  const start = new Date(year, qStartMonth - 1, 1);
  const end = endOfMonth(new Date(year, qStartMonth + 2 - 1, 1));
  return {
    startIso: localDateToIso(start),
    endIso: localDateToIso(end),
  };
}

function calendarHalfWindow(dateIso: string): CashbackCapPeriodWindow {
  const { year, month } = parseIsoDate(dateIso);
  const halfStartMonth = month <= 6 ? 1 : 7;
  const start = new Date(year, halfStartMonth - 1, 1);
  const end =
    halfStartMonth === 1
      ? endOfMonth(new Date(year, 5, 1))
      : endOfYear(new Date(year, 0, 1));
  return {
    startIso: localDateToIso(start),
    endIso: localDateToIso(end),
  };
}

function calendarYearWindow(dateIso: string): CashbackCapPeriodWindow {
  const d = isoToLocalDate(dateIso);
  return {
    startIso: localDateToIso(startOfYear(d)),
    endIso: localDateToIso(endOfYear(d)),
  };
}

function fyChunkWindowForDate(
  dateIso: string,
  fyStartMonth: number,
  chunkMonths: FyChunkMonths,
): CashbackCapPeriodWindow {
  const parts = parseIsoDate(dateIso);
  const now = isoToLocalDate(dateIso);
  const idx = fyChunkIndex(parts, fyStartMonth, chunkMonths);
  const current = fyChunkRange({
    fyStartMonth,
    chunkMonths,
    offsetFromNow: 0,
    now,
  });
  const currentIdx = fyChunkIndex(
    parseIsoDate(current.startIso),
    fyStartMonth,
    chunkMonths,
  );
  const offset = currentIdx - idx;
  const win = fyChunkRange({
    fyStartMonth,
    chunkMonths,
    offsetFromNow: offset,
    now,
  });
  return { startIso: win.startIso, endIso: win.endIso };
}

export function capPeriodWindowForDate(args: {
  periodKind: CashbackCapPeriodKind;
  dateIso: string;
  billingCycleDay: number | null;
  fyStartMonth: number;
}): CashbackCapPeriodWindow | null {
  const { periodKind, dateIso, billingCycleDay, fyStartMonth } = args;
  parseIsoDate(dateIso);

  switch (periodKind) {
    case 'statement_month':
      if (billingCycleDay == null) return null;
      return statementMonthWindow(dateIso, billingCycleDay);
    case 'statement_quarter':
      if (billingCycleDay == null) return null;
      return statementAlignedMultiCycleWindow(dateIso, billingCycleDay, 3);
    case 'statement_half':
      if (billingCycleDay == null) return null;
      return statementAlignedMultiCycleWindow(dateIso, billingCycleDay, 6);
    case 'statement_year':
      if (billingCycleDay == null) return null;
      return statementAlignedMultiCycleWindow(dateIso, billingCycleDay, 12);
    case 'calendar_month':
      return calendarMonthWindow(dateIso);
    case 'calendar_quarter':
      return calendarQuarterWindow(dateIso);
    case 'calendar_half':
      return calendarHalfWindow(dateIso);
    case 'calendar_year':
      return calendarYearWindow(dateIso);
    case 'fy_quarter':
      return fyChunkWindowForDate(dateIso, fyStartMonth, 3);
    case 'fy_half':
      return fyChunkWindowForDate(dateIso, fyStartMonth, 6);
    default:
      return null;
  }
}

function windowsOverlap(
  a: CashbackCapPeriodWindow,
  b: CashbackCapPeriodWindow,
): boolean {
  return a.startIso <= b.endIso && b.startIso <= a.endIso;
}

function stepPeriodBack(
  periodKind: CashbackCapPeriodKind,
  window: CashbackCapPeriodWindow,
  billingCycleDay: number | null,
  fyStartMonth: number,
): CashbackCapPeriodWindow | null {
  const midIso = window.startIso;
  switch (periodKind) {
    case 'statement_month':
    case 'statement_quarter':
    case 'statement_half':
    case 'statement_year':
      if (billingCycleDay == null) return null;
      return capPeriodWindowForDate({
        periodKind,
        dateIso: addCalendarDaysIso(window.startIso, -1),
        billingCycleDay,
        fyStartMonth,
      });
    case 'calendar_month': {
      const d = isoToLocalDate(midIso);
      const prev = new Date(d.getFullYear(), d.getMonth() - 1, 15);
      return calendarMonthWindow(localDateToIso(prev));
    }
    case 'calendar_quarter':
      return capPeriodWindowForDate({
        periodKind,
        dateIso: addCalendarDaysIso(window.startIso, -1),
        billingCycleDay,
        fyStartMonth,
      });
    case 'calendar_half':
      return capPeriodWindowForDate({
        periodKind,
        dateIso: addCalendarDaysIso(window.startIso, -1),
        billingCycleDay,
        fyStartMonth,
      });
    case 'calendar_year': {
      const y = parseIsoDate(window.startIso).year - 1;
      return calendarYearWindow(`${y}-07-01`);
    }
    case 'fy_quarter':
    case 'fy_half':
      return capPeriodWindowForDate({
        periodKind,
        dateIso: addCalendarDaysIso(window.startIso, -1),
        billingCycleDay,
        fyStartMonth,
      });
    default:
      return null;
  }
}

/** All distinct cap periods for a rule that intersect [rangeStart, rangeEnd]. */
export function listCapPeriodsIntersectingRange(args: {
  periodKind: CashbackCapPeriodKind;
  rangeStartIso: string;
  rangeEndIso: string;
  billingCycleDay: number | null;
  fyStartMonth: number;
}): CashbackCapPeriodWindow[] {
  const range: CashbackCapPeriodWindow = {
    startIso: args.rangeStartIso,
    endIso: args.rangeEndIso,
  };
  const seed = capPeriodWindowForDate({
    periodKind: args.periodKind,
    dateIso: args.rangeEndIso,
    billingCycleDay: args.billingCycleDay,
    fyStartMonth: args.fyStartMonth,
  });
  if (!seed) return [];

  const out: CashbackCapPeriodWindow[] = [];
  const seen = new Set<string>();
  let cursor: CashbackCapPeriodWindow | null = seed;

  for (let i = 0; i < MAX_PERIOD_WALK && cursor; i++) {
    const key = `${cursor.startIso}|${cursor.endIso}`;
    if (!seen.has(key) && windowsOverlap(cursor, range)) {
      seen.add(key);
      out.push(cursor);
    }
    if (cursor.startIso <= args.rangeStartIso) break;
    cursor = stepPeriodBack(
      args.periodKind,
      cursor,
      args.billingCycleDay,
      args.fyStartMonth,
    );
  }

  out.sort((a, b) => (a.startIso < b.startIso ? -1 : 1));
  return out;
}

/**
 * Inclusive date span that covers every cap period intersecting the filter
 * window. Analysis must load lines for this span so a yearly cap on a
 * December view still sees January–November.
 */
export function capCoverageSpan(args: {
  rules: readonly { periodKind: CashbackCapPeriodKind; accountId: string }[];
  rangeStartIso: string;
  rangeEndIso: string;
  accountBillingDays: ReadonlyMap<string, number | null>;
  fyStartMonth: number;
}): CashbackCapPeriodWindow {
  let startIso = args.rangeStartIso;
  let endIso = args.rangeEndIso;
  for (const rule of args.rules) {
    const periods = listCapPeriodsIntersectingRange({
      periodKind: rule.periodKind,
      rangeStartIso: args.rangeStartIso,
      rangeEndIso: args.rangeEndIso,
      billingCycleDay: args.accountBillingDays.get(rule.accountId) ?? null,
      fyStartMonth: args.fyStartMonth,
    });
    for (const period of periods) {
      if (period.startIso < startIso) startIso = period.startIso;
      if (period.endIso > endIso) endIso = period.endIso;
    }
  }
  return { startIso, endIso };
}

export function isCashbackCapPeriodKind(
  value: string,
): value is CashbackCapPeriodKind {
  return (CASHBACK_CAP_PERIOD_KINDS as readonly string[]).includes(value);
}
