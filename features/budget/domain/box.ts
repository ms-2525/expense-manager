/**
 * One visible Budget time box. Day / week / month / year reuse Analysis
 * grain bounds. Quarter and half-year key off Settings FY start month
 * (H1 = FY months 0–5, never calendar Jan–Jun).
 */

import {
  differenceInCalendarDays,
  differenceInCalendarWeeks,
  endOfMonth,
  format,
} from 'date-fns';

import { buildAnalysisPeriodAtOffset } from '@/domain/analysis';
import {
  clampFyStartMonth,
  isoToLocalDate,
  localDateToIso,
  parseIsoDate,
  todayIsoLocal,
  type CalendarParts,
} from '@/domain/dates';

import type { BudgetBox, BudgetGrain } from './types';

const ANALYSIS_BOX_GRAINS = ['day', 'week', 'month', 'year'] as const;

function isAnalysisBoxGrain(
  grain: BudgetGrain,
): grain is (typeof ANALYSIS_BOX_GRAINS)[number] {
  return (ANALYSIS_BOX_GRAINS as readonly string[]).includes(grain);
}

function fyStartYear(parts: CalendarParts, fyMonth: number): number {
  return parts.month >= fyMonth ? parts.year : parts.year - 1;
}

function monthsSinceFyStart(parts: CalendarParts, fyMonth: number): number {
  return (
    (parts.year - fyStartYear(parts, fyMonth)) * 12 + (parts.month - fyMonth)
  );
}

function fyChunkIndex(
  parts: CalendarParts,
  fyMonth: number,
  chunkMonths: 3 | 6,
): number {
  const startYear = fyStartYear(parts, fyMonth);
  return (
    startYear * (12 / chunkMonths) +
    Math.floor(monthsSinceFyStart(parts, fyMonth) / chunkMonths)
  );
}

function fyChunkRange(
  fyMonth: number,
  offsetFromNow: number,
  chunkMonths: 3 | 6,
  now: Date,
): { start: Date; end: Date; indexInFy: number } {
  const parts: CalendarParts = {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
  };
  const startYear = fyStartYear(parts, fyMonth);
  const currentChunk = Math.floor(
    monthsSinceFyStart(parts, fyMonth) / chunkMonths,
  );
  const targetChunk = currentChunk - offsetFromNow;
  const start = new Date(
    startYear,
    fyMonth - 1 + targetChunk * chunkMonths,
    1,
    12,
    0,
    0,
    0,
  );
  const end = endOfMonth(
    new Date(
      startYear,
      fyMonth - 1 + targetChunk * chunkMonths + (chunkMonths - 1),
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
  return { start, end, indexInFy };
}

export function formatBudgetGrainLabel(grain: BudgetGrain): string {
  switch (grain) {
    case 'day':
      return 'Day';
    case 'week':
      return 'Week';
    case 'month':
      return 'Month';
    case 'quarter':
      return 'Quarter';
    case 'half-year':
      return 'Half-year';
    case 'year':
      return 'Year';
  }
}

/**
 * Offset of the box containing `dateIso` relative to the box containing today
 * (0 = current; 1 = previous; negative = future).
 */
export function budgetBoxOffsetForIso(
  grain: BudgetGrain,
  fyStartMonth: number,
  dateIso: string,
  now: Date = new Date(),
): number {
  const fy = clampFyStartMonth(fyStartMonth);
  const todayParts = parseIsoDate(todayIsoLocal(now));
  const dateParts = parseIsoDate(dateIso);
  const today = isoToLocalDate(todayIsoLocal(now));
  const date = isoToLocalDate(dateIso);

  switch (grain) {
    case 'day':
      return differenceInCalendarDays(today, date);
    case 'week':
      return differenceInCalendarWeeks(today, date, { weekStartsOn: 1 });
    case 'month':
      return (
        todayParts.year * 12 +
        todayParts.month -
        (dateParts.year * 12 + dateParts.month)
      );
    case 'quarter':
      return fyChunkIndex(todayParts, fy, 3) - fyChunkIndex(dateParts, fy, 3);
    case 'half-year':
      return fyChunkIndex(todayParts, fy, 6) - fyChunkIndex(dateParts, fy, 6);
    case 'year':
      return fyStartYear(todayParts, fy) - fyStartYear(dateParts, fy);
  }
}

export function buildBudgetBox(
  grain: BudgetGrain,
  fyStartMonth: number,
  offsetFromNow: number,
  now: Date = new Date(),
): BudgetBox {
  const fy = clampFyStartMonth(fyStartMonth);
  const offset = Number.isFinite(offsetFromNow)
    ? Math.floor(offsetFromNow)
    : 0;

  if (isAnalysisBoxGrain(grain)) {
    const period = buildAnalysisPeriodAtOffset(grain, fy, offset);
    return {
      grain,
      startIso: period.startIso,
      endIso: period.endIso,
      label: period.label,
      range: period.range,
    };
  }

  const chunkMonths = grain === 'quarter' ? 3 : 6;
  const chunk = fyChunkRange(fy, offset, chunkMonths, now);
  const prefix = grain === 'quarter' ? 'Q' : 'H';
  const fyYear = fyStartYear(
    {
      year: chunk.start.getFullYear(),
      month: chunk.start.getMonth() + 1,
      day: chunk.start.getDate(),
    },
    fy,
  );
  return {
    grain,
    startIso: localDateToIso(chunk.start),
    endIso: localDateToIso(chunk.end),
    label: `${prefix}${chunk.indexInFy + 1} FY${String(fyYear).slice(2)}`,
    range: `${format(chunk.start, 'MMM yy')} to ${format(chunk.end, 'MMM yy')}`,
  };
}

export function budgetBoxContaining(
  grain: BudgetGrain,
  fyStartMonth: number,
  dateIso: string,
  now: Date = new Date(),
): BudgetBox {
  return buildBudgetBox(
    grain,
    fyStartMonth,
    budgetBoxOffsetForIso(grain, fyStartMonth, dateIso, now),
    now,
  );
}
