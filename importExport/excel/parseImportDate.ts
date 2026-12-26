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
  // Excel's fake 1900-02-29 means serials 1–59 are one day later than the
  // 1899-12-30 epoch; serial 60+ uses the standard epoch.
  const epochMs =
    whole < 60 ? Date.UTC(1899, 11, 31) : Date.UTC(1899, 11, 30);
  const utcMs = epochMs + whole * 86_400_000;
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
  // ExcelJS represents date cells as UTC instants (including date+time cells).
  // Always read the UTC civil day so a time near midnight never shifts in IST.
  return partsToIso({
    year: value.getUTCFullYear(),
    month: value.getUTCMonth() + 1,
    day: value.getUTCDate(),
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
