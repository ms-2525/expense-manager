/**
 * Settings-FY chunks: quarter (3 months) and half-year (6 months).
 * One source of truth for Analysis Quarter and Budget Quarter / Half-year.
 * Month index is 1–12; Date construction uses fyStartMonth - 1.
 */

import { endOfMonth, format } from 'date-fns';

import {
  isoToLocalDate,
  localDateToIso,
  type CalendarParts,
} from './calendarDate';
import {
  clampFyStartMonth,
  fyStartYearFromParts,
} from './homePeriod';

export const FY_QUARTER_MONTHS = 3;
export const FY_HALF_YEAR_MONTHS = 6;
export type FyChunkMonths = 3 | 6;

export type FyChunkWindow = {
  startIso: string;
  endIso: string;
  /** 0-based index inside the FY (quarter 0–3, half-year 0–1). */
  indexInFy: number;
  fyStartYear: number;
};

function monthsSinceFyStart(
  parts: Pick<CalendarParts, 'year' | 'month'>,
  fyMonth: number,
): number {
  return (
    (parts.year - fyStartYearFromParts(parts.year, parts.month, fyMonth)) * 12 +
    (parts.month - fyMonth)
  );
}

function partsFromNow(now: Date): Pick<CalendarParts, 'year' | 'month'> {
  return { year: now.getFullYear(), month: now.getMonth() + 1 };
}

/** Absolute chunk index so subtraction yields “how many chunks apart”. */
export function fyChunkIndex(
  parts: Pick<CalendarParts, 'year' | 'month'>,
  fyStartMonth: number,
  chunkMonths: FyChunkMonths,
): number {
  const fy = clampFyStartMonth(fyStartMonth);
  const startYear = fyStartYearFromParts(parts.year, parts.month, fy);
  return (
    startYear * (12 / chunkMonths) +
    Math.floor(monthsSinceFyStart(parts, fy) / chunkMonths)
  );
}

/**
 * Inclusive ISO window. `offsetFromNow` 0 = chunk containing `now`;
 * 1 = previous; negative = future.
 */
export function fyChunkRange(args: {
  fyStartMonth: number;
  chunkMonths: FyChunkMonths;
  offsetFromNow?: number;
  now?: Date;
}): FyChunkWindow {
  const fy = clampFyStartMonth(args.fyStartMonth);
  const chunkMonths = args.chunkMonths;
  const now = args.now ?? new Date();
  const raw = args.offsetFromNow;
  const offset = Number.isFinite(raw) ? Math.floor(raw as number) : 0;
  const parts = partsFromNow(now);
  const startYear = fyStartYearFromParts(parts.year, parts.month, fy);
  const currentChunk = Math.floor(monthsSinceFyStart(parts, fy) / chunkMonths);
  const targetChunk = currentChunk - offset;
  const start = new Date(
    startYear,
    fy - 1 + targetChunk * chunkMonths,
    1,
    12,
    0,
    0,
    0,
  );
  const end = endOfMonth(
    new Date(
      startYear,
      fy - 1 + targetChunk * chunkMonths + (chunkMonths - 1),
      1,
      12,
      0,
      0,
      0,
    ),
  );
  const chunksPerYear = 12 / chunkMonths;
  const indexInFy =
    ((targetChunk % chunksPerYear) + chunksPerYear) % chunksPerYear;
  return {
    startIso: localDateToIso(start),
    endIso: localDateToIso(end),
    indexInFy,
    fyStartYear: fyStartYearFromParts(
      start.getFullYear(),
      start.getMonth() + 1,
      fy,
    ),
  };
}

export function formatFyChunkLabel(
  kind: 'quarter' | 'half-year',
  indexInFy: number,
  fyStartYear: number,
): string {
  const prefix = kind === 'quarter' ? 'Q' : 'H';
  return `${prefix}${indexInFy + 1} FY${String(fyStartYear).slice(2)}`;
}

export function formatFyChunkRangeLabel(startIso: string, endIso: string): string {
  return `${format(isoToLocalDate(startIso), 'MMM yy')} to ${format(isoToLocalDate(endIso), 'MMM yy')}`;
}
