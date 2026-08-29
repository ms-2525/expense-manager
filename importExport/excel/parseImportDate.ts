/**
 * Import date boundary — Excel serial / Date cells + text YYYY-MM-DD only.
 * Rejects ambiguous regional text (PRD §14.4 / ticket 09).
 */

import { isValid } from 'date-fns';

import {
  assertIsoDate,
  DateFormatError,
  ISO_DATE_PATTERN,
  partsToIso,
} from '@/domain/dates';

/**
 * Excel serial day 1 = 1899-12-31 in the 1900 date system (with Lotus leap bug).
 * Serial 25569 = 1970-01-01 UTC. Use whole-day floor for date-only cells.
 */
function excelSerialToIso(serial: number): string {
  if (!Number.isFinite(serial)) {
    throw new DateFormatError('Invalid Excel date serial.');
  }
  // Whole days only; time fraction ignored for ledger dates.
  const whole = Math.floor(serial);
  if (whole < 1 || whole > 2958465) {
    throw new DateFormatError('Excel date serial out of range.');
  }
  // Excel epoch: day 0 = 1899-12-30 (accounts for 1900 leap bug for serial ≥ 60).
  const utcMs = Date.UTC(1899, 11, 30) + whole * 86_400_000;
  const d = new Date(utcMs);
  if (!isValid(d)) {
    throw new DateFormatError('Invalid Excel date serial.');
  }
  return partsToIso({
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
  });
}

function dateObjectToIso(value: Date): string {
  if (!isValid(value)) {
    throw new DateFormatError('Invalid date cell.');
  }
  // ExcelJS / Excel may hand UTC midnight *or* device-local midnight.
  // UTC midnight → UTC civil day (Excel serial). Otherwise local civil day
  // so IST local-midnight Dates are not shifted back one day.
  const utcMidnight =
    value.getUTCHours() === 0 &&
    value.getUTCMinutes() === 0 &&
    value.getUTCSeconds() === 0 &&
    value.getUTCMilliseconds() === 0;
  if (utcMidnight) {
    return partsToIso({
      year: value.getUTCFullYear(),
      month: value.getUTCMonth() + 1,
      day: value.getUTCDate(),
    });
  }
  return partsToIso({
    year: value.getFullYear(),
    month: value.getMonth() + 1,
    day: value.getDate(),
  });
}

/**
 * Parse a Data-sheet Date cell into storage ISO `YYYY-MM-DD`.
 * Accepts: Date object, Excel serial number, text `YYYY-MM-DD`.
 * Rejects: empty, regional slash/dash text, other formats.
 */
export function parseImportDateCell(value: unknown): string {
  if (value == null || value === '') {
    throw new DateFormatError('Date is required.');
  }

  if (value instanceof Date) {
    const iso = dateObjectToIso(value);
    assertIsoDate(iso);
    return iso;
  }

  if (typeof value === 'number') {
    const iso = excelSerialToIso(value);
    assertIsoDate(iso);
    return iso;
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) {
      throw new DateFormatError('Date is required.');
    }
    if (!ISO_DATE_PATTERN.test(trimmed)) {
      throw new DateFormatError(
        'Use YYYY-MM-DD or an Excel date cell. Ambiguous text dates are rejected.',
      );
    }
    assertIsoDate(trimmed);
    return trimmed;
  }

  // ExcelJS rich text / formula result objects
  if (typeof value === 'object' && value !== null && 'result' in value) {
    return parseImportDateCell((value as { result: unknown }).result);
  }

  throw new DateFormatError(
    'Use YYYY-MM-DD or an Excel date cell. Ambiguous text dates are rejected.',
  );
}
