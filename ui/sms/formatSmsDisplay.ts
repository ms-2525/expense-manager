/**
 * Single home for SMS UI date/time strings.
 * Always goes through domain `formatIsoForDisplay` / `formatHmForDisplay`
 * (profile settings) — never hard-coded `d MMM` patterns.
 */

import { format, parseISO } from 'date-fns';

import {
  formatHmForDisplay,
  formatIsoForDisplay,
  type DateDisplayFormat,
  type TimeDisplayFormat,
} from '@/domain/dates';
import type { SmsCandidate } from '@/domain/sms';

/** Full ISO instant → profile date · time (with weekday on the date). */
export function formatSmsTimestamp(
  iso: string,
  dateDisplayFormat: DateDisplayFormat,
  timeDisplayFormat: TimeDisplayFormat,
): string {
  const at = parseISO(iso);
  const dateIso = format(at, 'yyyy-MM-dd');
  const dateLabel = formatIsoForDisplay(dateIso, dateDisplayFormat);
  const timeHm = format(at, 'HH:mm');
  const timeLabel = formatHmForDisplay(timeHm, timeDisplayFormat);

  return `${dateLabel} · ${timeLabel}`;
}

/**
 * Compact transaction date on candidate cards / notification summary.
 * No weekday (day section headers already show it).
 */
export function formatSmsCandidateDate(
  candidate: Pick<
    SmsCandidate,
    'transactionDate' | 'transactionTime' | 'dateSource'
  >,
  dateDisplayFormat: DateDisplayFormat,
  timeDisplayFormat: TimeDisplayFormat = '24h',
): string {
  const dateLabel = formatIsoForDisplay(
    candidate.transactionDate,
    dateDisplayFormat,
    { withWeekday: false },
  );
  if (candidate.dateSource === 'received' && candidate.transactionTime) {
    const hm = candidate.transactionTime.slice(0, 5);
    const timeLabel = formatHmForDisplay(hm, timeDisplayFormat);
    return `${dateLabel} · ${timeLabel}`;
  }
  return dateLabel;
}

/** Expanded card + stored notes line — one string contract. */
export function formatSmsReceivedLine(
  receivedAt: string,
  dateDisplayFormat: DateDisplayFormat,
  timeDisplayFormat: TimeDisplayFormat,
): string {
  return `[SMS Rcvd: ${formatSmsTimestamp(
    receivedAt,
    dateDisplayFormat,
    timeDisplayFormat,
  )}]`;
}

/** Human-readable last SMS sync stamp for dialogs and settings copy. */
export function formatSmsLastSyncAt(
  iso: string | null,
  dateDisplayFormat: DateDisplayFormat,
  timeDisplayFormat: TimeDisplayFormat,
): string {
  if (!iso) return 'Never synced';
  return formatSmsTimestamp(iso, dateDisplayFormat, timeDisplayFormat);
}

/** SMS body stored on transactions — matches inbox expanded card copy. */
export function formatAttachedSmsBody(
  body: string,
  receivedAt: string,
  dateDisplayFormat: DateDisplayFormat,
  timeDisplayFormat: TimeDisplayFormat,
): string {
  return `${body}\n${formatSmsReceivedLine(
    receivedAt,
    dateDisplayFormat,
    timeDisplayFormat,
  )}`;
}
