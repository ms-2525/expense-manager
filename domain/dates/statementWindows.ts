/**
 * Statement cycle windows for credit-card status (Cards tab).
 *
 * Pure calendar math: given billing cycle day, grace days, and today ISO,
 * build the open window + closed windows (newest first) with due dates.
 *
 * Rules (to-spec):
 * - Period for close day C: day after previous close → close inclusive.
 * - Open cycle stays open through the entire statement-close civil day.
 * - Due date = close + grace (calendar days via date-fns).
 * - Short months clamp cycle day (reuse statementCloseParts).
 * - Cards uses full history from opening / first txn (not a 12-cycle cap).
 */

import {
  parseIsoDate,
  partsToIso,
  type CalendarParts,
} from './calendarDate';
import {
  addCalendarDaysIso,
  addCalendarMonthsIso,
  MAX_PAYMENT_GRACE_DAYS,
  MIN_PAYMENT_GRACE_DAYS,
  statementCloseParts,
} from './paymentGrace';

/**
 * @deprecated Prefer `buildStatementWindowsFromHistory` for Cards.
 * Kept for tests / callers that want a fixed closed count.
 */
export const DEFAULT_CLOSED_STATEMENT_WINDOWS = 12;

/** Safety cap while walking months backward (~50 years). */
const MAX_HISTORY_CLOSED_WINDOWS = 600;

export type StatementWindow = {
  /** Inclusive period start (day after previous close). */
  startIso: string;
  /** Statement close date (inclusive end of period). */
  closeIso: string;
  /** Payment due date = close + grace. */
  dueIso: string;
  isOpen: boolean;
};

function assertBillingCycleDay(billingCycleDay: number): void {
  if (
    !Number.isInteger(billingCycleDay) ||
    billingCycleDay < 1 ||
    billingCycleDay > 31
  ) {
    throw new Error(
      `Billing cycle day must be a whole number from 1 to 31; got ${billingCycleDay}.`,
    );
  }
}

function assertGraceDays(graceDays: number): void {
  if (
    !Number.isInteger(graceDays) ||
    graceDays < MIN_PAYMENT_GRACE_DAYS ||
    graceDays > MAX_PAYMENT_GRACE_DAYS
  ) {
    throw new Error(
      `Payment grace days must be a whole number from ${MIN_PAYMENT_GRACE_DAYS} to ${MAX_PAYMENT_GRACE_DAYS}; got ${graceDays}.`,
    );
  }
}

/** Shift year/month by `deltaMonths` (may be negative). Month is 1–12. */
export function addMonthsParts(
  year: number,
  month: number,
  deltaMonths: number,
): { year: number; month: number } {
  // Use day-1 date so month arithmetic never depends on day-of-month.
  const d = new Date(year, month - 1 + deltaMonths, 1);
  return { year: d.getFullYear(), month: d.getMonth() + 1 };
}

/** Statement close inside one calendar month. Shared with multi-cycle cashback caps. */
export function closeIsoInMonth(
  year: number,
  month: number,
  billingCycleDay: number,
): string {
  return partsToIso(statementCloseParts(year, month, billingCycleDay));
}

/**
 * Most recent statement close strictly before `beforeIso`.
 * Walks months backward until the clamped close is &lt; beforeIso.
 */
export function previousStatementCloseIso(
  beforeIso: string,
  billingCycleDay: number,
): string {
  assertBillingCycleDay(billingCycleDay);
  parseIsoDate(beforeIso);

  let { year, month } = parseIsoDate(beforeIso);
  for (let i = 0; i < MAX_HISTORY_CLOSED_WINDOWS; i++) {
    const closeIso = closeIsoInMonth(year, month, billingCycleDay);
    if (closeIso < beforeIso) return closeIso;
    ({ year, month } = addMonthsParts(year, month, -1));
  }
  throw new Error(
    `Could not find previous statement close before ${beforeIso} for cycle day ${billingCycleDay}.`,
  );
}

function windowForClose(
  closeIso: string,
  billingCycleDay: number,
  graceDays: number,
  isOpen: boolean,
): StatementWindow {
  const prevClose = previousStatementCloseIso(closeIso, billingCycleDay);
  const startIso = addCalendarDaysIso(prevClose, 1);
  const dueIso = addCalendarDaysIso(closeIso, graceDays);
  return { startIso, closeIso, dueIso, isOpen };
}

/**
 * Statement close that contains `dateIso` (open through the whole close day).
 * After that close, rolls to the next month’s close.
 */
export function statementCloseContainingDate(
  dateIso: string,
  billingCycleDay: number,
): string {
  const t = parseIsoDate(dateIso);
  let closeIso = closeIsoInMonth(t.year, t.month, billingCycleDay);
  if (dateIso > closeIso) {
    const next = addMonthsParts(t.year, t.month, 1);
    closeIso = closeIsoInMonth(next.year, next.month, billingCycleDay);
  }
  return closeIso;
}

/**
 * Inclusive statement cycle (day after previous close → close) that contains
 * `dateIso`. Same window as Cards / cap `statement_month`.
 */
export function statementCycleWindowForDate(
  dateIso: string,
  billingCycleDay: number,
): { startIso: string; endIso: string } {
  assertBillingCycleDay(billingCycleDay);
  parseIsoDate(dateIso);
  const closeIso = statementCloseContainingDate(dateIso, billingCycleDay);
  const prevClose = previousStatementCloseIso(closeIso, billingCycleDay);
  return {
    startIso: addCalendarDaysIso(prevClose, 1),
    endIso: closeIso,
  };
}

/** True when `[startIso, endIso]` is exactly one statement cycle. */
export function isStatementCycleWindow(
  startIso: string,
  endIso: string,
  billingCycleDay: number,
): boolean {
  const cycle = statementCycleWindowForDate(startIso, billingCycleDay);
  return cycle.startIso === startIso && cycle.endIso === endIso;
}

/**
 * Move one statement cycle. `dir` +1 = older, −1 = newer.
 * Newer than the open cycle (as of `asOfIso`) returns null.
 * Older than `maxOlderMonths` before `asOfIso` returns null.
 */
export function shiftStatementCycleWindow(args: {
  startIso: string;
  endIso: string;
  billingCycleDay: number;
  dir: 1 | -1;
  asOfIso: string;
  maxOlderMonths?: number;
}): { startIso: string; endIso: string } | null {
  const current = statementCycleWindowForDate(
    args.endIso,
    args.billingCycleDay,
  );
  const open = statementCycleWindowForDate(args.asOfIso, args.billingCycleDay);
  if (args.dir === -1) {
    if (current.endIso >= open.endIso) return null;
    const newerStart = addCalendarDaysIso(current.endIso, 1);
    const newer = statementCycleWindowForDate(
      newerStart,
      args.billingCycleDay,
    );
    if (newer.endIso > open.endIso) return null;
    return newer;
  }
  const olderEnd = previousStatementCloseIso(
    current.endIso,
    args.billingCycleDay,
  );
  const older = statementCycleWindowForDate(olderEnd, args.billingCycleDay);
  const maxOlderMonths = args.maxOlderMonths ?? 120;
  if (
    Number.isInteger(maxOlderMonths) &&
    maxOlderMonths > 0 &&
    older.startIso < addCalendarMonthsIso(args.asOfIso, -maxOlderMonths)
  ) {
    return null;
  }
  return older;
}

/**
 * Open statement window as of `todayIso`.
 * Close remains open through the entire close civil day (today ≤ close → still open).
 * When today is after this month’s close, open window is next month’s close.
 */
export function openStatementWindow(
  todayIso: string,
  billingCycleDay: number,
  graceDays: number,
): StatementWindow {
  assertBillingCycleDay(billingCycleDay);
  assertGraceDays(graceDays);
  parseIsoDate(todayIso);

  const closeIso = statementCloseContainingDate(todayIso, billingCycleDay);
  return windowForClose(closeIso, billingCycleDay, graceDays, true);
}

/**
 * Open window + `closedCount` prior closed windows, **newest first**.
 * Prefer `buildStatementWindowsFromHistory` for full Cards history.
 */
export function buildStatementWindows(
  todayIso: string,
  billingCycleDay: number,
  graceDays: number,
  closedCount: number = DEFAULT_CLOSED_STATEMENT_WINDOWS,
): StatementWindow[] {
  assertBillingCycleDay(billingCycleDay);
  assertGraceDays(graceDays);
  if (!Number.isInteger(closedCount) || closedCount < 0) {
    throw new Error(
      `closedCount must be a non-negative integer; got ${closedCount}.`,
    );
  }

  const open = openStatementWindow(todayIso, billingCycleDay, graceDays);
  const out: StatementWindow[] = [open];
  let cursorClose = open.closeIso;

  for (let i = 0; i < closedCount; i++) {
    const closeIso = previousStatementCloseIso(cursorClose, billingCycleDay);
    out.push(windowForClose(closeIso, billingCycleDay, graceDays, false));
    cursorClose = closeIso;
  }

  return out;
}

/**
 * Open + every closed window whose statement close is on/after `historyFromIso`.
 * **Newest first.** Use for Cards: pass opening as-of (or earliest txn date).
 *
 * Walks backward from the open close until a close falls strictly before
 * `historyFromIso` (that older window is omitted).
 */
export function buildStatementWindowsFromHistory(
  todayIso: string,
  billingCycleDay: number,
  graceDays: number,
  historyFromIso: string,
): StatementWindow[] {
  assertBillingCycleDay(billingCycleDay);
  assertGraceDays(graceDays);
  parseIsoDate(todayIso);
  parseIsoDate(historyFromIso);

  const open = openStatementWindow(todayIso, billingCycleDay, graceDays);
  const out: StatementWindow[] = [open];
  let cursorClose = open.closeIso;

  for (let i = 0; i < MAX_HISTORY_CLOSED_WINDOWS; i++) {
    const closeIso = previousStatementCloseIso(cursorClose, billingCycleDay);
    // Fully before history start — stop (do not include).
    if (closeIso < historyFromIso) break;
    out.push(windowForClose(closeIso, billingCycleDay, graceDays, false));
    cursorClose = closeIso;
  }

  return out;
}

/**
 * Upcoming statement close dates whose morning-after fire falls in
 * `[todayIso, todayIso + horizonMonths]`. Close day itself is still open.
 */
export function listUpcomingStatementCloseIsos(
  todayIso: string,
  billingCycleDay: number,
  horizonMonths: number,
): string[] {
  assertBillingCycleDay(billingCycleDay);
  parseIsoDate(todayIso);
  if (!Number.isInteger(horizonMonths) || horizonMonths < 1) {
    throw new Error(
      `horizonMonths must be a positive integer; got ${horizonMonths}.`,
    );
  }

  const horizonEndIso = addCalendarMonthsIso(todayIso, horizonMonths);
  const t = parseIsoDate(todayIso);
  let closeIso = closeIsoInMonth(t.year, t.month, billingCycleDay);
  if (todayIso > closeIso) {
    const next = addMonthsParts(t.year, t.month, 1);
    closeIso = closeIsoInMonth(next.year, next.month, billingCycleDay);
  }

  const closes: string[] = [];
  for (let i = 0; i < horizonMonths + 2; i++) {
    const fireIso = addCalendarDaysIso(closeIso, 1);
    if (fireIso >= todayIso && fireIso <= horizonEndIso) {
      closes.push(closeIso);
    }
    if (fireIso > horizonEndIso) break;
    const parts = parseIsoDate(closeIso);
    const next = addMonthsParts(parts.year, parts.month, 1);
    closeIso = closeIsoInMonth(next.year, next.month, billingCycleDay);
  }
  return closes;
}

/** Parts helper for tests / callers that already have year-month. */
export function statementCloseIso(
  year: number,
  month: number,
  billingCycleDay: number,
): string {
  assertBillingCycleDay(billingCycleDay);
  return closeIsoInMonth(year, month, billingCycleDay);
}

export type { CalendarParts };
