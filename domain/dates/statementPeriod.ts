/**
 * Derive statement period copy from a credit-card billing cycle day.
 *
 * Example: cycle day 15 → "16 of previous month to 15 of current month"
 * (statement runs from the day after last close through this close day).
 */

import {
  formatIsoRangeForDisplay,
  parseIsoDate,
  partsToIso,
  todayIsoLocal,
  type DateDisplayFormat,
} from './calendarDate';
import {
  addCalendarDaysIso,
  statementCloseParts,
} from './paymentGrace';
import { previousStatementCloseIso } from './statementWindows';

/** FieldLabel hint — shown in brackets, same shape as payment grace (`e.g.`). */
export const BILLING_CYCLE_DAY_HINT = '1–31, e.g. 15';

export function statementPeriodFromBillingCycleDay(
  cycleDay: number,
): string | null {
  if (!Number.isInteger(cycleDay) || cycleDay < 1 || cycleDay > 31) {
    return null;
  }

  // Day 31: next day wraps to 1 of the following calendar month,
  // which is "current" relative to a close on the last day.
  if (cycleDay === 31) {
    return '1 of current month to 31 of current month';
  }

  return `${cycleDay + 1} of previous month to ${cycleDay} of current month`;
}

/**
 * This calendar month’s statement window as a Settings-format range.
 * Previous close comes from `previousStatementCloseIso` (same walk as Cards),
 * so a clamped close (31 → 30 Apr) still uses 31 Mar, not close-minus-month.
 */
function exampleStatementRange(
  cycleDay: number,
  displayFormat: DateDisplayFormat,
  referenceIso: string,
): string | null {
  const ref = parseIsoDate(referenceIso);
  const closeIso = partsToIso(
    statementCloseParts(ref.year, ref.month, cycleDay),
  );
  const startIso = addCalendarDaysIso(
    previousStatementCloseIso(closeIso, cycleDay),
    1,
  );
  const range = formatIsoRangeForDisplay(startIso, closeIso, displayFormat);
  return range || null;
}

/**
 * Live helper under Billing cycle day (AccountForm + BillTrackerForm).
 * Same shape as `paymentDueFromGraceLabel`: rule + bracketed dated e.g.
 * Cycle 15 in Mar → "Statement period: 16 of previous month to 15 of current month (e.g. 16-02-2026 to 15-03-2026)".
 */
export function statementPeriodLiveLabel(
  cycleDay: number,
  displayFormat: DateDisplayFormat,
  referenceIso: string = todayIsoLocal(),
): string | null {
  const period = statementPeriodFromBillingCycleDay(cycleDay);
  if (!period) return null;
  const example = exampleStatementRange(cycleDay, displayFormat, referenceIso);
  if (!example) return `Statement period: ${period}`;
  return `Statement period: ${period} (e.g. ${example})`;
}

/**
 * Parse raw form text (e.g. "15") into a cycle day, or null if empty/invalid
 * (soft — for live helpers).
 */
export function parseBillingCycleDayInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (!/^\d{1,2}$/.test(trimmed)) return null;
  const n = Number.parseInt(trimmed, 10);
  if (!Number.isInteger(n) || n < 1 || n > 31) return null;
  return n;
}

/**
 * Form submit: empty → null; non-empty invalid → throw with a clear message.
 */
export function requireBillingCycleDay(
  raw: string,
  fieldLabel = 'Billing cycle day',
): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const n = parseBillingCycleDayInput(raw);
  if (n == null) {
    throw new Error(`${fieldLabel} must be a whole number from 1 to 31.`);
  }
  return n;
}
