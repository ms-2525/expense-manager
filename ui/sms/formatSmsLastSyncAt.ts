import { format, parseISO } from 'date-fns';

import {
  formatHmForDisplay,
  formatIsoForDisplay,
  type DateDisplayFormat,
  type TimeDisplayFormat,
} from '@/domain/dates';

/** Human-readable SMS ISO timestamp using profile date & time formats. */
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
  return `${body}\n[SMS Rcvd: ${formatSmsTimestamp(
    receivedAt,
    dateDisplayFormat,
    timeDisplayFormat,
  )}]`;
}
