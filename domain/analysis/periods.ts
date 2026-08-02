/**
 * Analysis period windows — last-N bucketing across grain resolutions.
 * Pure domain; no storage or UI imports.
 */

import {
  addDays,
  addMonths,
  addWeeks,
  endOfMonth,
  endOfWeek,
  format,
  startOfMonth,
  startOfWeek,
} from 'date-fns';

import {
  clampFyStartMonth,
  DEFAULT_FY_START_MONTH,
  isoToLocalDate,
  localDateToIso,
} from '@/domain/dates';

export const ANALYSIS_GRAINS = ['day', 'week', 'month', 'quarter', 'year'] as const;
export type AnalysisGrain = (typeof ANALYSIS_GRAINS)[number];

const LAST_N = 4;

export type AnalysisPeriod = {
  /** Short label (e.g. "2 Aug", "Jul", "Q1 FY26") */
  label: string;
  /** Human range label (e.g. "28 Jul – 3 Aug", "1 – 31 Aug") */
  range: string;
  /** Inclusive start ISO */
  startIso: string;
  /** Inclusive end ISO */
  endIso: string;
};

export type AnalysisWindow = {
  grain: AnalysisGrain;
  periods: [AnalysisPeriod, AnalysisPeriod, AnalysisPeriod, AnalysisPeriod];
};

function fyQuarterRange(fyMonth: number, quarterIndex: number): { start: Date; end: Date; label: string } {
  // quarterIndex 0 = current FY Q1 (first quarter after fyMonth), -1 = previous Q, etc.
  const today = new Date();
  const calMonth = today.getMonth() + 1;
  const calYear = today.getFullYear();
  const fyStartYear = calMonth >= fyMonth ? calYear : calYear - 1;

  // Current quarter offset from FY start
  const monthsSinceFyStart = (calYear - fyStartYear) * 12 + (calMonth - fyMonth);
  const currentQuarter = Math.floor(monthsSinceFyStart / 3);

  const targetQuarter = currentQuarter + quarterIndex;

  const quarterStartMonth = fyMonth + targetQuarter * 3;
  // Normalize into calendar year
  const absYear = fyStartYear + Math.floor(quarterStartMonth / 12);
  const absMonth = ((quarterStartMonth % 12) + 12) % 12; // 0-11
  const start = new Date(absYear, absMonth, 1);
  const end = new Date(absYear, absMonth + 2, 1);
  end.setMonth(end.getMonth() + 1);
  end.setDate(0);

  const fyLabel = fyStartYear + fyMonth - 1 >= 1
    ? `FY${String(fyStartYear).slice(2)}`
    : `FY${String(fyStartYear).slice(2)}`;
  const qLabel = `Q${targetQuarter + 1}`;
  const qNum = ((targetQuarter % 4) + 4) % 4 + 1;

  return {
    start,
    end,
    label: `Q${qNum}`,
  };
}

function quarterRangeForOffset(fyMonth: number, offsetFromNow: number): { start: Date; end: Date; label: string } {
  const today = new Date();
  const calMonth = today.getMonth() + 1;
  const calYear = today.getFullYear();
  const fyStartYear = calMonth >= fyMonth ? calYear : calYear - 1;

  const monthsSinceFyStart = (calYear - fyStartYear) * 12 + (calMonth - fyMonth);
  const currentQuarter = Math.floor(monthsSinceFyStart / 3);
  const targetQuarter = currentQuarter + offsetFromNow;

  const quarterStartMonth = fyMonth + targetQuarter * 3;
  const absYear = fyStartYear + Math.floor(quarterStartMonth / 12);
  const absMonth = ((quarterStartMonth % 12) + 12) % 12;

  const start = new Date(absYear, absMonth, 1);
  const endMonth = new Date(absYear, absMonth + 2, 1);
  const end = endOfMonth(endMonth);

  return {
    start,
    end,
    label: `Q${((targetQuarter % 4) + 4) % 4 + 1} FY${String(absYear).slice(2)}`,
  };
}

export function buildAnalysisWindow(
  grain: AnalysisGrain,
  fyStartMonth: number = DEFAULT_FY_START_MONTH,
): AnalysisWindow {
  const fy = clampFyStartMonth(fyStartMonth);
  const periods: AnalysisPeriod[] = [];

  for (let i = 0; i < LAST_N; i++) {
    periods.push(buildPeriod(grain, i, fy));
  }

  return { grain, periods: periods as [AnalysisPeriod, AnalysisPeriod, AnalysisPeriod, AnalysisPeriod] };
}

function buildPeriod(grain: AnalysisGrain, offsetFromNow: number, fyMonth: number): AnalysisPeriod {
  const today = new Date();
  today.setHours(12, 0, 0, 0);

  switch (grain) {
    case 'day': {
      const d = addDays(today, -offsetFromNow);
      const iso = localDateToIso(d);
      return {
        label: format(d, 'd MMM'),
        range: format(d, 'EEE d MMM yyyy'),
        startIso: iso,
        endIso: iso,
      };
    }
    case 'week': {
      const anchor = addWeeks(today, -offsetFromNow);
      const start = startOfWeek(anchor, { weekStartsOn: 1 });
      const end = endOfWeek(anchor, { weekStartsOn: 1 });
      return {
        label: offsetFromNow === 0 ? 'This week' : `${offsetFromNow}w ago`,
        range: `${format(start, 'd MMM')} – ${format(end, 'd MMM')}`,
        startIso: localDateToIso(start),
        endIso: localDateToIso(end),
      };
    }
    case 'month': {
      const anchor = addMonths(today, -offsetFromNow);
      const start = startOfMonth(anchor);
      const end = endOfMonth(anchor);
      return {
        label: format(start, 'MMM'),
        range: `${format(start, 'd')} – ${format(end, 'd MMM')}`,
        startIso: localDateToIso(start),
        endIso: localDateToIso(end),
      };
    }
    case 'quarter': {
      const r = quarterRangeForOffset(fyMonth, -offsetFromNow);
      return {
        label: r.label,
        range: `${format(r.start, 'MMM')} – ${format(r.end, 'MMM')}`,
        startIso: localDateToIso(r.start),
        endIso: localDateToIso(r.end),
      };
    }
    case 'year': {
      const todayD = new Date();
      const calMonth = todayD.getMonth() + 1;
      const calYear = todayD.getFullYear();
      const fyStartYear = calMonth >= fyMonth ? calYear : calYear - 1;
      const targetFyYear = fyStartYear - offsetFromNow;

      const start = new Date(targetFyYear, fyMonth - 1, 1);
      const end = new Date(targetFyYear + 1, fyMonth - 1, 0);

      return {
        label: `FY${String(targetFyYear).slice(2)}`,
        range: `${format(start, 'MMM yy')} – ${format(end, 'MMM yy')}`,
        startIso: localDateToIso(start),
        endIso: localDateToIso(end),
      };
    }
    default: {
      const _exhaustive: never = grain;
      throw new Error(`Unknown grain: ${_exhaustive}`);
    }
  }
}

export function formatGrainLabel(grain: AnalysisGrain): string {
  switch (grain) {
    case 'day': return 'Day';
    case 'week': return 'Week';
    case 'month': return 'Month';
    case 'quarter': return 'Quarter';
    case 'year': return 'Year';
    default: {
      const _exhaustive: never = grain;
      return _exhaustive;
    }
  }
}

export function periodRangeLabel(period: AnalysisPeriod): string {
  return period.range;
}
