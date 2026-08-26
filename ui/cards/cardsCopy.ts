/**
 * Presentational copy helpers for Cards hub/detail.
 * No money/FIFO rules — only string labels from domain facts.
 */

import type { HubLastStatus } from '@/domain/creditCardStatus';
import { formatIsoForDisplay, type DateDisplayFormat } from '@/domain/dates';

export function pluralDays(n: number): string {
  return n === 1 ? '1 day' : `${n} days`;
}

export function inNextDaysLabel(days: number): string {
  if (days <= 0) return 'today';
  if (days === 1) return 'tomorrow';
  return `in next ${pluralDays(days)}`;
}

export function pastDaysLabel(daysAgo: number): string {
  if (daysAgo <= 0) return 'today';
  if (daysAgo === 1) return 'yesterday';
  return `${pluralDays(daysAgo)} ago`;
}

/** Last-statement close is almost always in the past. */
export function lastStatementDaysLabel(statementDays: number): string {
  if (statementDays >= 0) return inNextDaysLabel(statementDays);
  return pastDaysLabel(-statementDays);
}

/** Countdown under due date until settled; then Paid. */
export function lastDueDatePillLabel(status: HubLastStatus): string {
  if (status.kind === 'paid') return 'Paid';
  if (status.kind === 'overdue') {
    return overdueDaysLabel(status.days ?? 0);
  }
  return inNextDaysLabel(status.days ?? 0);
}

export function hubLastStatusLabel(status: HubLastStatus): string {
  if (status.kind === 'paid') return 'Paid';
  if (status.kind === 'overdue') {
    return `Overdue ${pluralDays(status.days ?? 0)}`;
  }
  return `Due in ${pluralDays(status.days ?? 0)}`;
}

export function overdueDaysLabel(days: number): string {
  return `Overdue ${pluralDays(days)}`;
}

export function dueInDaysLabel(days: number): string {
  return `Due in ${pluralDays(days)}`;
}

export function lateByDaysLabel(days: number): string {
  return `Late by ${pluralDays(days)}`;
}

/**
 * Closed unpaid cycle title chip. Short so the period range stays one line
 * next to the pill (`Payment pending` wrapped `14-Jul-2026 to 13-Aug-2026`).
 */
export const CYCLE_PAYMENT_PENDING_LABEL = 'Pymt pending';

/** Compact period range for cycle titles / statement stack header. */
export function formatPeriodRangeLabel(
  startIso: string,
  endIso: string,
  dateDisplayFormat: DateDisplayFormat,
): string {
  const start = formatIsoForDisplay(startIso, dateDisplayFormat, {
    withWeekday: false,
  });
  const end = formatIsoForDisplay(endIso, dateDisplayFormat, {
    withWeekday: false,
  });
  return `${start} to ${end}`;
}

export function formatCardDate(
  iso: string,
  dateDisplayFormat: DateDisplayFormat,
): string {
  return formatIsoForDisplay(iso, dateDisplayFormat, { withWeekday: false });
}
