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

function formatIsoHmForDisplay(
  iso: string,
  timeDisplayFormat: TimeDisplayFormat,
): string {
  const at = parseISO(iso);
  return formatHmForDisplay(format(at, 'HH:mm'), timeDisplayFormat);
}

/** Full ISO instant → profile date · time (with weekday on the date). */
export function formatSmsTimestamp(
  iso: string,
  dateDisplayFormat: DateDisplayFormat,
  timeDisplayFormat: TimeDisplayFormat,
): string {
  const at = parseISO(iso);
  const dateIso = format(at, 'yyyy-MM-dd');
  const dateLabel = formatIsoForDisplay(dateIso, dateDisplayFormat);
  const timeLabel = formatIsoHmForDisplay(iso, timeDisplayFormat);

  return `${dateLabel} · ${timeLabel}`;
}

/**
 * Compact transaction date/time on candidate cards / notification summary.
 * No weekday (day section headers already show it).
 * Time is only the clock parsed from the SMS (or the arrival clock when the
 * date itself is the arrival day). Do not fill in arrival time for an
 * in-message date.
 */
export function smsCandidateDateTimeLabels(
  candidate: Pick<
    SmsCandidate,
    'transactionDate' | 'transactionTime' | 'dateSource'
  >,
  dateDisplayFormat: DateDisplayFormat,
  timeDisplayFormat: TimeDisplayFormat = '24h',
): { date: string; time: string | null } {
  const date = formatIsoForDisplay(
    candidate.transactionDate,
    dateDisplayFormat,
    { withWeekday: false },
  );
  if (!candidate.transactionTime) {
    return { date, time: null };
  }
  const hm = candidate.transactionTime.slice(0, 5);
  return {
    date,
    time: formatHmForDisplay(hm, timeDisplayFormat),
  };
}

/** Inbox card time under the date — sibling of “Amount not detected”. */
export const SMS_INBOX_TIME_NOT_FOUND = 'No time found';

export function smsInboxCardTimeLine(
  time: string | null,
  dateSource: SmsCandidate['dateSource'],
): { text: string; missing: boolean } | null {
  if (time) return { text: time, missing: false };
  if (dateSource === 'message') {
    return { text: SMS_INBOX_TIME_NOT_FOUND, missing: true };
  }
  return null;
}

/** Single-line date · time for notifications / compact summaries. */
export function formatSmsCandidateDate(
  candidate: Pick<
    SmsCandidate,
    'transactionDate' | 'transactionTime' | 'dateSource'
  >,
  dateDisplayFormat: DateDisplayFormat,
  timeDisplayFormat: TimeDisplayFormat = '24h',
): string {
  const { date, time } = smsCandidateDateTimeLabels(
    candidate,
    dateDisplayFormat,
    timeDisplayFormat,
  );
  return time ? `${date} · ${time}` : date;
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
