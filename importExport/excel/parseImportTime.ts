/**
 * Import time boundary — Excel time cells + text → storage HH:mm.
 * Blank → null (date-only). Mirrors parseImportDateCell.
 */

import {
  DateFormatError,
  pad2,
  parseTimeToHm,
} from '@/domain/dates';

/**
 * Excel stores time as fraction of a day (and may include a whole-day serial).
 * Round to nearest minute to avoid binary float noise (e.g. 09:29:59.999).
 */
function excelSerialToHm(serial: number): string {
  if (!Number.isFinite(serial)) {
    throw new DateFormatError('Invalid Excel time serial.');
  }
  let dayFraction = serial % 1;
  if (dayFraction < 0) dayFraction += 1;
  // Near-1.0 after rounding can mean 24:00 → treat as 00:00 next day clock.
  let totalMinutes = Math.round(dayFraction * 24 * 60);
  if (totalMinutes === 24 * 60) totalMinutes = 0;
  const hour = Math.floor(totalMinutes / 60);
  const minute = totalMinutes % 60;
  return `${pad2(hour)}:${pad2(minute)}`;
}

function dateObjectToHm(value: Date): string {
  if (Number.isNaN(value.getTime())) {
    throw new DateFormatError('Invalid time cell.');
  }
  return `${pad2(value.getUTCHours())}:${pad2(value.getUTCMinutes())}`;
}

/**
 * Parse a Transactions-sheet Time cell into storage `HH:mm` or null.
 * Accepts: blank, text (parseTimeToHm), Date, Excel serial / day fraction.
 */
export function parseImportTimeCell(value: unknown): string | null {
  if (value == null || value === '') return null;

  if (value instanceof Date) {
    return dateObjectToHm(value);
  }

  if (typeof value === 'number') {
    return excelSerialToHm(value);
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return null;
    return parseTimeToHm(trimmed);
  }

  if (typeof value === 'object' && value !== null && 'result' in value) {
    return parseImportTimeCell((value as { result: unknown }).result);
  }

  throw new DateFormatError(
    'Use HH:mm (24-hour), h:mm AM/PM, or an Excel time cell.',
  );
}
