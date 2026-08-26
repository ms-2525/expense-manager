/**
 * Payment grace / statement close helpers (PRD §9.2b).
 * Calendar arithmetic via date-fns (PRD §6.2 / §19.1).
 */

import { addDays, addMonths, format, getDaysInMonth, parse } from 'date-fns';

import {
  formatIsoForDisplay,
  parseIsoDate,
  partsToIso,
  todayIsoLocal,
  type CalendarParts,
  type DateDisplayFormat,
} from './calendarDate';

/** Typical issuer grace is ~15–25; allow a wider safe range. */
export const MIN_PAYMENT_GRACE_DAYS = 1;
export const MAX_PAYMENT_GRACE_DAYS = 45;

/** FieldLabel hint — shown in brackets (AccountForm + BillTrackerForm). */
export const PAYMENT_GRACE_PERIOD_HINT = 'days after statement, e.g. 18–20';

const PARSE_REF = new Date(2000, 0, 1, 12, 0, 0, 0);

/**
 * Days in a civil month, for clamping billing cycle day.
 */
export function daysInMonth(year: number, month: number): number {
  return getDaysInMonth(new Date(year, month - 1, 1));
}

/** Clamp a preferred day-of-month into a real day for that month (e.g. 31 → 28 in Feb). */
export function clampDayOfMonth(
  year: number,
  month: number,
  preferredDay: number,
): number {
  const dim = daysInMonth(year, month);
  return Math.min(Math.max(1, preferredDay), dim);
}

/** Statement close date for cycle day in a given month (handles short months). */
export function statementCloseParts(
  year: number,
  month: number,
  billingCycleDay: number,
): CalendarParts {
  return {
    year,
    month,
    day: clampDayOfMonth(year, month, billingCycleDay),
  };
}

/** Add whole calendar days to an ISO date (civil arithmetic via date-fns). */
export function addCalendarDaysIso(iso: string, days: number): string {
  parseIsoDate(iso); // validate storage shape first
  const base = parse(iso, 'yyyy-MM-dd', PARSE_REF);
  return format(addDays(base, days), 'yyyy-MM-dd');
}

/** Add whole calendar months to an ISO date (civil arithmetic via date-fns). */
export function addCalendarMonthsIso(iso: string, months: number): string {
  parseIsoDate(iso);
  const base = parse(iso, 'yyyy-MM-dd', PARSE_REF);
  return format(addMonths(base, months), 'yyyy-MM-dd');
}

/**
 * Human copy for payment due from statement close + grace days.
 * Uses this calendar month’s statement day as the example (clamped for short months).
 * Dates follow Settings (`formatIsoForDisplay`, no weekday) — not a hardcoded `d MMM`.
 */
export function paymentDueFromGraceLabel(
  billingCycleDay: number,
  graceDays: number,
  displayFormat: DateDisplayFormat,
  referenceIso: string = todayIsoLocal(),
): string | null {
  if (
    !Number.isInteger(billingCycleDay) ||
    billingCycleDay < 1 ||
    billingCycleDay > 31
  ) {
    return null;
  }
  if (
    !Number.isInteger(graceDays) ||
    graceDays < MIN_PAYMENT_GRACE_DAYS ||
    graceDays > MAX_PAYMENT_GRACE_DAYS
  ) {
    return null;
  }

  const ref = parseIsoDate(referenceIso);
  const statementParts = statementCloseParts(
    ref.year,
    ref.month,
    billingCycleDay,
  );
  const statementIso = partsToIso(statementParts);
  const dueIso = addCalendarDaysIso(statementIso, graceDays);
  const statementLabel = formatIsoForDisplay(statementIso, displayFormat, {
    withWeekday: false,
  });
  const dueLabel = formatIsoForDisplay(dueIso, displayFormat, {
    withWeekday: false,
  });

  return (
    `Due ${graceDays} days after statement ` +
    `(e.g. statement ${statementLabel} → due ${dueLabel})`
  );
}

/** Parse form text into grace days, or null if empty/invalid (soft — for live helpers). */
export function parsePaymentGraceDaysInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (!/^\d{1,2}$/.test(trimmed)) return null;
  const n = Number.parseInt(trimmed, 10);
  if (
    !Number.isInteger(n) ||
    n < MIN_PAYMENT_GRACE_DAYS ||
    n > MAX_PAYMENT_GRACE_DAYS
  ) {
    return null;
  }
  return n;
}

/**
 * Form submit: empty → null; non-empty invalid → throw with a clear message.
 */
export function requirePaymentGraceDays(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const n = parsePaymentGraceDaysInput(raw);
  if (n == null) {
    throw new Error(
      `Payment grace period must be a whole number from ${MIN_PAYMENT_GRACE_DAYS} to ${MAX_PAYMENT_GRACE_DAYS}.`,
    );
  }
  return n;
}
