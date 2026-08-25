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
  assertCustomRange,
  clampFyStartMonth,
  DEFAULT_FY_START_MONTH,
  isoToLocalDate,
  localDateToIso,
} from '@/domain/dates';

export const ANALYSIS_GRAINS = ['day', 'week', 'month', 'quarter', 'year'] as const;
export type AnalysisGrain = (typeof ANALYSIS_GRAINS)[number];

/** Default last-N window (overview + reports). */
export const DEFAULT_ANALYSIS_PERIOD_COUNT = 4;
export const ANALYSIS_PERIOD_COUNT_MIN = 1;
export const ANALYSIS_PERIOD_COUNT_MAX = 12;

export function clampAnalysisPeriodCount(n: number): number {
  if (!Number.isFinite(n)) return DEFAULT_ANALYSIS_PERIOD_COUNT;
  return Math.min(
    ANALYSIS_PERIOD_COUNT_MAX,
    Math.max(ANALYSIS_PERIOD_COUNT_MIN, Math.floor(n)),
  );
}

export type AnalysisPeriod = {
  /** Short label (e.g. "2 Aug", "Jul", "Q1 FY26") */
  label: string;
  /** Human range label (e.g. "28 Jul to 3 Aug", "1 to 31 Aug") */
  range: string;
  /** Inclusive start ISO */
  startIso: string;
  /** Inclusive end ISO */
  endIso: string;
};

export type AnalysisCustomRange = {
  startIso: string;
  endIso: string;
};

export type AnalysisWindow = {
  grain: AnalysisGrain;
  /** Newest first; length is periodCount (1–12). Custom mode always has 1. */
  periods: AnalysisPeriod[];
  periodCount: number;
  /**
   * How many grain steps the newest column is shifted into the past
   * (0 = ending at “now”, 1 = one period earlier, …). Always 0 in custom mode.
   */
  periodOffset: number;
  /**
   * When set, the window is one inclusive custom date range (Home custom
   * rules: max 360 days via {@link assertCustomRange}).
   */
  customRange: AnalysisCustomRange | null;
};

/** Cap how far back the window can slide (grain steps). */
export const ANALYSIS_PERIOD_OFFSET_MAX = 120;

export function clampAnalysisPeriodOffset(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.min(ANALYSIS_PERIOD_OFFSET_MAX, Math.max(0, Math.floor(n)));
}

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

/**
 * Last-N period window ending at `periodOffset` grain steps before “now”.
 * periods[0] = newest column (at the anchor); periods[n-1] = oldest.
 */
export function buildAnalysisWindow(
  grain: AnalysisGrain,
  fyStartMonth: number = DEFAULT_FY_START_MONTH,
  periodCount: number = DEFAULT_ANALYSIS_PERIOD_COUNT,
  periodOffset: number = 0,
): AnalysisWindow {
  const fy = clampFyStartMonth(fyStartMonth);
  const n = clampAnalysisPeriodCount(periodCount);
  const offset = clampAnalysisPeriodOffset(periodOffset);
  const periods: AnalysisPeriod[] = [];

  for (let i = 0; i < n; i++) {
    periods.push(buildPeriod(grain, offset + i, fy));
  }

  return {
    grain,
    periods,
    periodCount: n,
    periodOffset: offset,
    customRange: null,
  };
}

/**
 * Single-period window for an inclusive custom date range.
 * Validates span with Home’s {@link assertCustomRange} (max 360 days).
 * `previousGrain` is kept so leaving custom can restore the last grain.
 */
export function buildCustomAnalysisWindow(
  startIso: string,
  endIso: string,
  previousGrain: AnalysisGrain = 'month',
): AnalysisWindow {
  const range = assertCustomRange(startIso, endIso);
  const period = buildCustomPeriod(range.startIso, range.endIso);
  return {
    grain: previousGrain,
    periods: [period],
    periodCount: 1,
    periodOffset: 0,
    customRange: range,
  };
}

function buildCustomPeriod(startIso: string, endIso: string): AnalysisPeriod {
  const start = isoToLocalDate(startIso);
  const end = isoToLocalDate(endIso);
  if (startIso === endIso) {
    return {
      label: format(start, 'd MMM yy'),
      range: format(start, 'd MMM yyyy'),
      startIso,
      endIso,
    };
  }
  return {
    label: `${format(start, 'd MMM')}–${format(end, 'd MMM')}`,
    range: `${format(start, 'd MMM yyyy')} to ${format(end, 'd MMM yyyy')}`,
    startIso,
    endIso,
  };
}

/**
 * One grain box at `offsetFromNow` steps from today (0 = current box).
 * Unlike {@link buildAnalysisWindow}, offset is not clamped to last-N —
 * Budget arrows may step into the future (negative offset).
 */
export function buildAnalysisPeriodAtOffset(
  grain: AnalysisGrain,
  fyStartMonth: number = DEFAULT_FY_START_MONTH,
  offsetFromNow: number = 0,
): AnalysisPeriod {
  const fy = clampFyStartMonth(fyStartMonth);
  const offset = Number.isFinite(offsetFromNow) ? Math.floor(offsetFromNow) : 0;
  return buildPeriod(grain, offset, fy);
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
        label:
          offsetFromNow === 0
            ? 'This week'
            : `${format(start, 'd MMM')}–${format(end, 'd MMM')}`,
        range: `${format(start, 'd MMM')} to ${format(end, 'd MMM yyyy')}`,
        startIso: localDateToIso(start),
        endIso: localDateToIso(end),
      };
    }
    case 'month': {
      const anchor = addMonths(today, -offsetFromNow);
      const start = startOfMonth(anchor);
      const end = endOfMonth(anchor);
      return {
        // Include year so history is unambiguous when sliding the window.
        label: format(start, 'MMM yy'),
        range: `${format(start, 'd MMM')} to ${format(end, 'd MMM yyyy')}`,
        startIso: localDateToIso(start),
        endIso: localDateToIso(end),
      };
    }
    case 'quarter': {
      const r = quarterRangeForOffset(fyMonth, -offsetFromNow);
      return {
        label: r.label,
        range: `${format(r.start, 'MMM yy')} to ${format(r.end, 'MMM yy')}`,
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
        range: `${format(start, 'MMM yy')} to ${format(end, 'MMM yy')}`,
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

/** Human label for the window navigator (oldest to newest). */
export function formatAnalysisWindowRange(window: AnalysisWindow): string {
  const newest = window.periods[0];
  const oldest = window.periods[window.periods.length - 1];
  if (!newest) return '';
  if (!oldest || oldest === newest) return newest.range;
  return `${oldest.label} to ${newest.label}`;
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

/** Chip / sheet label for last-N columns (e.g. "4 periods"). */
export function formatPeriodCountLabel(count: number): string {
  const n = clampAnalysisPeriodCount(count);
  return `${n} period${n !== 1 ? 's' : ''}`;
}

export function periodRangeLabel(period: AnalysisPeriod): string {
  return period.range;
}
