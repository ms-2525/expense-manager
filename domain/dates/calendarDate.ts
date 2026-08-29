/**
 * Calendar dates for the ledger (PRD: storage = ISO YYYY-MM-DD only).
 *
 * Rules:
 * - SQLite / domain always store `YYYY-MM-DD` (no locale, no time zone).
 * - UI may show DD-MM-YYYY / DD-MMM-YYYY / YYYY-MM-DD / MM-DD-YYYY + weekday.
 * - Display preference never rewrites stored strings.
 * - Parse always uses the user's known format so 05-01-2026 is not flipped.
 *
 * Arithmetic and format/parse use date-fns (PRD §6.2 / §19.1).
 */

import {
  differenceInCalendarDays,
  format,
  getDate,
  getDaysInMonth,
  getMonth,
  getYear,
  isValid,
  parse,
} from 'date-fns';

export const DATE_DISPLAY_FORMATS = [
  'DD-MM-YYYY',
  'DD-MMM-YYYY',
  'YYYY-MM-DD',
  'MM-DD-YYYY',
] as const;

export type DateDisplayFormat = (typeof DATE_DISPLAY_FORMATS)[number];

export const DEFAULT_DATE_DISPLAY_FORMAT: DateDisplayFormat = 'DD-MM-YYYY';

/** Storage / wire format — the only form allowed in SQLite date columns. */
export const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Product display format → date-fns pattern (fixed English month tokens). */
const DATE_FNS_PATTERNS: Record<DateDisplayFormat, string> = {
  'DD-MM-YYYY': 'dd-MM-yyyy',
  'DD-MMM-YYYY': 'dd-MMM-yyyy',
  'YYYY-MM-DD': 'yyyy-MM-dd',
  'MM-DD-YYYY': 'MM-dd-yyyy',
};

/** Fixed reference for date-fns parse (avoids “now” creeping into partial parses). */
const PARSE_REF = new Date(2000, 0, 1, 12, 0, 0, 0);

export class DateFormatError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DateFormatError';
  }
}

export type CalendarParts = {
  year: number;
  month: number; // 1–12
  day: number; // 1–31
};

export function isDateDisplayFormat(value: string): value is DateDisplayFormat {
  return (DATE_DISPLAY_FORMATS as readonly string[]).includes(value);
}

export function pad2(n: number): string {
  return n.toString().padStart(2, '0');
}

/**
 * True only if year/month/day form a real civil calendar date.
 * date-fns isValid + round-trip guards against overflow (e.g. 31 Feb).
 */
export function isValidCalendarParts(parts: CalendarParts): boolean {
  const { year, month, day } = parts;
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day)
  ) {
    return false;
  }
  if (year < 1900 || year > 2100) return false;
  if (month < 1 || month > 12) return false;
  if (day < 1 || day > 31) return false;

  const iso = `${year}-${pad2(month)}-${pad2(day)}`;
  const parsed = parse(iso, 'yyyy-MM-dd', PARSE_REF);
  if (!isValid(parsed)) return false;
  return (
    getYear(parsed) === year &&
    getMonth(parsed) + 1 === month &&
    getDate(parsed) === day
  );
}

/** Build storage string from validated parts. */
export function partsToIso(parts: CalendarParts): string {
  if (!isValidCalendarParts(parts)) {
    throw new DateFormatError(
      `Invalid calendar date ${parts.year}-${parts.month}-${parts.day}`,
    );
  }
  return `${parts.year}-${pad2(parts.month)}-${pad2(parts.day)}`;
}

/** Parse storage ISO only — rejects any other shape. */
export function parseIsoDate(iso: string): CalendarParts {
  const trimmed = iso.trim();
  const match = ISO_DATE_PATTERN.exec(trimmed);
  if (!match) {
    throw new DateFormatError(
      `Stored date must be YYYY-MM-DD; got "${iso}"`,
    );
  }
  const parts: CalendarParts = {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
  };
  if (!isValidCalendarParts(parts)) {
    throw new DateFormatError(`Invalid calendar date in storage: "${iso}"`);
  }
  return parts;
}

export function assertIsoDate(iso: string): string {
  parseIsoDate(iso);
  return iso.trim();
}

function dateFromIso(iso: string): Date {
  const { year, month, day } = parseIsoDate(iso);
  // Local noon — stable for format / weekday without UTC day shift.
  return new Date(year, month - 1, day, 12, 0, 0, 0);
}

/** Weekday short label for a storage ISO date (local civil day). */
export function weekdayShortFromIso(iso: string): string {
  return format(dateFromIso(iso), 'EEE');
}

/**
 * Format storage ISO for UI using the profile display format.
 * Always appends ` · Mon` style weekday when withWeekday is true (default).
 */
export function formatIsoForDisplay(
  iso: string,
  displayFormat: DateDisplayFormat,
  options?: { withWeekday?: boolean },
): string {
  const d = dateFromIso(iso);
  const body = format(d, DATE_FNS_PATTERNS[displayFormat]);
  if (options?.withWeekday === false) return body;
  return `${body} · ${format(d, 'EEE')}`;
}

/**
 * Last-txn labels (Home, ledger, Settings accounts, Cards statement).
 * Single-day fact — always weekday, same as Home AccountCard.
 */
export function formatLastTxnIsoForDisplay(
  iso: string,
  displayFormat: DateDisplayFormat,
): string {
  return formatIsoForDisplay(iso, displayFormat, { withWeekday: true });
}

/**
 * Inclusive date-range labels (search chips, ledger Recent).
 * Compact — no weekday. Both ends: glue **`to`**. Open start: **`From date`**.
 * Open end: **`Until date`**. Do not paint `…` for a missing side.
 */
export function formatIsoRangeForDisplay(
  startIso: string | null | undefined,
  endIso: string | null | undefined,
  displayFormat: DateDisplayFormat,
): string {
  const start = startIso
    ? formatIsoForDisplay(startIso, displayFormat, { withWeekday: false })
    : null;
  const end = endIso
    ? formatIsoForDisplay(endIso, displayFormat, { withWeekday: false })
    : null;
  if (start && end) {
    return start === end ? start : `${start} to ${end}`;
  }
  if (start) return `From ${start}`;
  if (end) return `Until ${end}`;
  return '';
}

/**
 * Parse a user-typed date using the **known** display format into storage ISO.
 * Never guesses locale: 05-01-2026 with DD-MM-YYYY → 2026-01-05 (not May).
 */
export function parseDisplayDateToIso(
  display: string,
  displayFormat: DateDisplayFormat,
): string {
  const trimmed = display.trim();
  if (!trimmed) {
    throw new DateFormatError('Date is required.');
  }

  // Strip optional " · Mon" / "· Mon" suffix from pickers / labels.
  const withoutWeekday = trimmed.replace(/\s*·\s*[A-Za-z]{3}\s*$/, '').trim();
  // Accept - or / separators for typing comfort; storage still ISO with dashes.
  const normalized = withoutWeekday.replace(/\//g, '-');

  // Title-case month token so "05-jan-2026" matches date-fns MMM.
  const forParse =
    displayFormat === 'DD-MMM-YYYY'
      ? normalizeMmmToken(normalized)
      : normalized;

  const pattern = DATE_FNS_PATTERNS[displayFormat];
  const parsed = parse(forParse, pattern, PARSE_REF);
  if (!isValid(parsed)) {
    throw new DateFormatError(
      `Use ${displayFormat} (e.g. ${exampleFor(displayFormat)}).`,
    );
  }

  const parts: CalendarParts = {
    year: getYear(parsed),
    month: getMonth(parsed) + 1,
    day: getDate(parsed),
  };
  if (!isValidCalendarParts(parts)) {
    throw new DateFormatError(
      `That is not a real calendar date for format ${displayFormat}.`,
    );
  }
  return partsToIso(parts);
}

/** Civil month key `YYYY-MM` (account month ledger / search pre-select). */
export const YEAR_MONTH_PATTERN = /^(\d{4})-(\d{2})$/;

/**
 * Inclusive ISO date range for a calendar month (`YYYY-MM`).
 * Returns null when the key is not a real civil month.
 */
export function inclusiveRangeForYearMonth(
  yearMonth: string,
): { startIso: string; endIso: string } | null {
  const match = YEAR_MONTH_PATTERN.exec(yearMonth.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    month < 1 ||
    month > 12 ||
    year < 1900 ||
    year > 2100
  ) {
    return null;
  }
  const dim = getDaysInMonth(new Date(year, month - 1, 1));
  return {
    startIso: `${year}-${pad2(month)}-01`,
    endIso: `${year}-${pad2(month)}-${pad2(dim)}`,
  };
}

/**
 * English month + year (`August 2026`) from a civil `YYYY-MM` key.
 * Bad input returns the original string — labels must not crash paint.
 */
export function formatYearMonthLabel(yearMonth: string): string {
  try {
    const d = parse(`${yearMonth}-01`, 'yyyy-MM-dd', PARSE_REF);
    if (!isValid(d)) return yearMonth;
    return format(d, 'MMMM yyyy');
  } catch {
    return yearMonth;
  }
}

/** Ensure MMM token is title-case (Jan) for date-fns locale English. */
function normalizeMmmToken(value: string): string {
  const chunks = value.split('-');
  if (chunks.length !== 3) return value;
  const month = chunks[1].trim();
  if (month.length < 3) return value;
  chunks[1] =
    month.charAt(0).toUpperCase() + month.slice(1, 3).toLowerCase();
  return chunks.join('-');
}

function exampleFor(format: DateDisplayFormat): string {
  // Fixed sample: 5 Jan 2026 — unambiguous across formats when format is known.
  switch (format) {
    case 'DD-MM-YYYY':
      return '05-01-2026';
    case 'DD-MMM-YYYY':
      return '05-Jan-2026';
    case 'MM-DD-YYYY':
      return '01-05-2026';
    case 'YYYY-MM-DD':
      return '2026-01-05';
    default: {
      const _exhaustive: never = format;
      return _exhaustive;
    }
  }
}

/** Today as storage ISO (local civil date — UI “today”, not UTC midnight). */
export function todayIsoLocal(now = new Date()): string {
  return partsToIso({
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
  });
}

/**
 * Signed calendar-day distance from `todayIso` to `iso`.
 * Positive = future, negative = past, 0 = same civil day.
 */
export function calendarDaysFromToday(
  iso: string,
  todayIso: string = todayIsoLocal(),
): number {
  return differenceInCalendarDays(dateFromIso(iso), dateFromIso(todayIso));
}

/**
 * Relative day label for UI (picker header, etc.).
 * `days` is always a positive count when type is past/future.
 */
export type RelativeDayFromToday =
  | { type: 'today' }
  | { type: 'past'; days: number }
  | { type: 'future'; days: number };

export function relativeDayFromToday(
  iso: string,
  todayIso: string = todayIsoLocal(),
): RelativeDayFromToday {
  const delta = calendarDaysFromToday(iso, todayIso);
  if (delta === 0) return { type: 'today' };
  if (delta < 0) return { type: 'past', days: -delta };
  return { type: 'future', days: delta };
}

/** Always lowercase — past and future share this word (audit #26). */
export function relativeDayUnitWord(count: number): 'day' | 'days' {
  return count === 1 ? 'day' : 'days';
}

/**
 * Plain-text relative day (matches {@link RelativeDayHint} copy).
 * Use for sheet titles, a11y labels, and tests — UI keeps the styled component.
 */
export function formatRelativeDayFromTodayLabel(
  iso: string,
  todayIso: string = todayIsoLocal(),
): string {
  const relative = relativeDayFromToday(iso, todayIso);
  if (relative.type === 'today') return 'today';
  const unit = relativeDayUnitWord(relative.days);
  if (relative.type === 'past') {
    return `${relative.days} ${unit} ago`;
  }
  return `in ${relative.days} ${unit}`;
}

/**
 * Convert storage ISO → local Date at noon local time.
 * Noon avoids DST edge cases when the native date picker mutates the Date.
 */
export function isoToLocalDate(iso: string): Date {
  return dateFromIso(iso);
}

/**
 * Convert a Date from the native picker → storage ISO using local Y/M/D only.
 * Never uses toISOString() (that can shift the calendar day in other timezones).
 */
export function localDateToIso(date: Date): string {
  return partsToIso({
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
  });
}

/**
 * Safety: storage value must stay identical after display round-trip.
 * Used in tests and as a regression check for format helpers.
 */
export function roundTripIsoThroughDisplay(
  iso: string,
  displayFormat: DateDisplayFormat,
): string {
  const display = formatIsoForDisplay(iso, displayFormat, { withWeekday: true });
  return parseDisplayDateToIso(display, displayFormat);
}
