/**
 * One visible Budget time box. Day / week / month / year reuse Analysis
 * grain bounds. Quarter and half-year use the shared FY-chunk helper
 * (same window as Analysis Quarter; H1 = first six FY months).
 */

import {
  differenceInCalendarDays,
  differenceInCalendarWeeks,
} from 'date-fns';

import { buildAnalysisPeriodAtOffset } from '@/domain/analysis';
import {
  clampFyStartMonth,
  formatFyChunkLabel,
  formatFyChunkRangeLabel,
  FY_HALF_YEAR_MONTHS,
  FY_QUARTER_MONTHS,
  fyChunkIndex,
  fyChunkRange,
  fyStartYearFromParts,
  isoToLocalDate,
  parseIsoDate,
  todayIsoLocal,
} from '@/domain/dates';

import type { BudgetBox, BudgetGrain } from './types';

const ANALYSIS_BOX_GRAINS = ['day', 'week', 'month', 'year'] as const;

function isAnalysisBoxGrain(
  grain: BudgetGrain,
): grain is (typeof ANALYSIS_BOX_GRAINS)[number] {
  return (ANALYSIS_BOX_GRAINS as readonly string[]).includes(grain);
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
      return (
        fyChunkIndex(todayParts, fy, FY_QUARTER_MONTHS) -
        fyChunkIndex(dateParts, fy, FY_QUARTER_MONTHS)
      );
    case 'half-year':
      return (
        fyChunkIndex(todayParts, fy, FY_HALF_YEAR_MONTHS) -
        fyChunkIndex(dateParts, fy, FY_HALF_YEAR_MONTHS)
      );
    case 'year':
      return (
        fyStartYearFromParts(todayParts.year, todayParts.month, fy) -
        fyStartYearFromParts(dateParts.year, dateParts.month, fy)
      );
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
    const period = buildAnalysisPeriodAtOffset(grain, fy, offset, now);
    return {
      grain,
      startIso: period.startIso,
      endIso: period.endIso,
      label: period.label,
      range: period.range,
    };
  }

  const chunk = fyChunkRange({
    fyStartMonth: fy,
    chunkMonths: grain === 'quarter' ? FY_QUARTER_MONTHS : FY_HALF_YEAR_MONTHS,
    offsetFromNow: offset,
    now,
  });
  return {
    grain,
    startIso: chunk.startIso,
    endIso: chunk.endIso,
    label: formatFyChunkLabel(
      grain === 'quarter' ? 'quarter' : 'half-year',
      chunk.indexInFy,
      chunk.fyStartYear,
    ),
    range: formatFyChunkRangeLabel(chunk.startIso, chunk.endIso),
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
