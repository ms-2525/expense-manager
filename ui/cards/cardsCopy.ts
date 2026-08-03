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
  return `in next ${pluralDays(days)}`;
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

/** Compact period range for hub “Lst stmt” line. */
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
