/**
 * Home period windows (ticket 08 / PRD §11.3) — date-fns only, civil calendar.
 *
 * Modes: day · week (Mon start) · month · Current financial year · custom ≤360 · all time.
 * Stepping moves the active window; all_time has no bounds and does not step.
 */

import {
  addDays,
  addMonths,
  differenceInCalendarDays,
  endOfMonth,
  endOfWeek,
  format,
  startOfMonth,
  startOfWeek,
} from 'date-fns';

import {
  formatIsoForDisplay,
  isoToLocalDate,
  localDateToIso,
  todayIsoLocal,
  type DateDisplayFormat,
} from './calendarDate';

export const HOME_PERIOD_MODES = [
  'day',
  'week',
  'month',
  'year',
  'custom',
  'all_time',
] as const;

export type HomePeriodMode = (typeof HOME_PERIOD_MODES)[number];

/** @deprecated Prefer HomePeriodMode — kept for existing imports during transition. */
export type HomePeriodKey = HomePeriodMode;

export const DEFAULT_FY_START_MONTH = 4; // April
export const MAX_CUSTOM_SPAN_DAYS = 360;

/** Inclusive ISO range for dated modes. */
export type HomePeriodRange = {
  startIso: string;
  endIso: string;
};

/** Resolved stats window — unbounded = all time (no date filter). */
export type HomePeriodWindow =
  | { bounded: true; startIso: string; endIso: string }
  | { bounded: false };

/**
 * Restorable period state (profile + UI).
 * - day/week/month/year: any ISO date inside the active window (anchor).
 * - custom: inclusive start/end.
 * - all_time: no dates.
 */
export type HomePeriodState =
  | { mode: 'day' | 'week' | 'month' | 'year'; anchorIso: string }
  | { mode: 'custom'; startIso: string; endIso: string }
  | { mode: 'all_time' };

export class HomePeriodError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'HomePeriodError';
  }
}

export function isHomePeriodMode(value: string): value is HomePeriodMode {
  return (HOME_PERIOD_MODES as readonly string[]).includes(value);
}

export function clampFyStartMonth(month: number): number {
  const n = Math.trunc(month);
  if (!Number.isFinite(n)) return DEFAULT_FY_START_MONTH;
  return Math.min(12, Math.max(1, n));
}

/** First launch / reset: current calendar month. */
export function defaultHomePeriodState(today: Date = new Date()): HomePeriodState {
  return { mode: 'month', anchorIso: localDateToIso(today) };
}

/** Default day window = today. */
export function dayHomePeriodState(today: Date = new Date()): HomePeriodState {
  return { mode: 'day', anchorIso: localDateToIso(today) };
}

/**
 * Inclusive calendar-day count of a custom range (start and end inclusive).
 */
export function customRangeDayCount(startIso: string, endIso: string): number {
  const start = isoToLocalDate(startIso);
  const end = isoToLocalDate(endIso);
  return differenceInCalendarDays(end, start) + 1;
}

/**
 * Validate custom inclusive range. Throws HomePeriodError when invalid.
 * Span must be 1…MAX_CUSTOM_SPAN_DAYS inclusive days.
 */
export function assertCustomRange(
  startIso: string,
  endIso: string,
): HomePeriodRange {
  let start = startIso;
  let end = endIso;
  if (start > end) {
    const tmp = start;
    start = end;
    end = tmp;
  }
  const days = customRangeDayCount(start, end);
  if (days < 1) {
    throw new HomePeriodError('Custom range needs a start and end date.');
  }
  if (days > MAX_CUSTOM_SPAN_DAYS) {
    throw new HomePeriodError(
      `Custom range can be at most ${MAX_CUSTOM_SPAN_DAYS} days.`,
    );
  }
  return { startIso: start, endIso: end };
}

function fyRangeForAnchor(
  anchor: Date,
  fyStartMonth: number,
): HomePeriodRange {
  const fyMonth = clampFyStartMonth(fyStartMonth);
  const calendarMonth = anchor.getMonth() + 1;
  const calendarYear = anchor.getFullYear();
  const fyStartYear =
    calendarMonth >= fyMonth ? calendarYear : calendarYear - 1;
  const start = new Date(fyStartYear, fyMonth - 1, 1);
  const end = new Date(fyStartYear + 1, fyMonth - 1, 0);
  return {
    startIso: localDateToIso(start),
    endIso: localDateToIso(end),
  };
}

function boundedRangeForMode(
  mode: 'day' | 'week' | 'month' | 'year',
  anchorIso: string,
  fyStartMonth: number,
): HomePeriodRange {
  const anchor = isoToLocalDate(anchorIso);
  switch (mode) {
    case 'day': {
      return { startIso: anchorIso, endIso: anchorIso };
    }
    case 'week': {
      const start = startOfWeek(anchor, { weekStartsOn: 1 });
      const end = endOfWeek(anchor, { weekStartsOn: 1 });
      return {
        startIso: localDateToIso(start),
        endIso: localDateToIso(end),
      };
    }
    case 'month': {
      return {
        startIso: localDateToIso(startOfMonth(anchor)),
        endIso: localDateToIso(endOfMonth(anchor)),
      };
    }
    case 'year':
      return fyRangeForAnchor(anchor, fyStartMonth);
    default: {
      const _exhaustive: never = mode;
      return _exhaustive;
    }
  }
}

/**
 * Resolve the stats window for a period state.
 */
export function resolveHomePeriodWindow(
  state: HomePeriodState,
  fyStartMonth: number = DEFAULT_FY_START_MONTH,
): HomePeriodWindow {
  if (state.mode === 'all_time') {
    return { bounded: false };
  }
  if (state.mode === 'custom') {
    const range = assertCustomRange(state.startIso, state.endIso);
    return { bounded: true, ...range };
  }
  const range = boundedRangeForMode(
    state.mode,
    state.anchorIso,
    fyStartMonth,
  );
  return { bounded: true, ...range };
}

/**
 * Legacy helper: range for “current” day/week/month/year around `now`.
 * Prefer resolveHomePeriodWindow + HomePeriodState for full product behaviour.
 */
export function homePeriodRange(
  key: Exclude<HomePeriodMode, 'custom' | 'all_time'>,
  now: Date = new Date(),
  fyStartMonth: number = DEFAULT_FY_START_MONTH,
): HomePeriodRange {
  const window = resolveHomePeriodWindow(
    { mode: key, anchorIso: localDateToIso(now) },
    fyStartMonth,
  );
  if (!window.bounded) {
    throw new HomePeriodError('Unexpected unbounded window.');
  }
  return { startIso: window.startIso, endIso: window.endIso };
}

/** ISO dates compare lexicographically for YYYY-MM-DD. */
export function isoDateInInclusiveRange(
  isoDate: string,
  startIso: string,
  endIso: string,
): boolean {
  return isoDate >= startIso && isoDate <= endIso;
}

export function isoDateInHomeWindow(
  isoDate: string,
  window: HomePeriodWindow,
): boolean {
  if (!window.bounded) return true;
  return isoDateInInclusiveRange(isoDate, window.startIso, window.endIso);
}

/**
 * Step the window one unit forward (+1) or backward (−1).
 * all_time is a no-op (returns the same state).
 */
export function stepHomePeriod(
  state: HomePeriodState,
  direction: 1 | -1,
  fyStartMonth: number = DEFAULT_FY_START_MONTH,
): HomePeriodState {
  if (state.mode === 'all_time') return state;

  if (state.mode === 'custom') {
    const range = assertCustomRange(state.startIso, state.endIso);
    const spanDays = customRangeDayCount(range.startIso, range.endIso);
    const delta = direction * spanDays;
    return {
      mode: 'custom',
      startIso: localDateToIso(addDays(isoToLocalDate(range.startIso), delta)),
      endIso: localDateToIso(addDays(isoToLocalDate(range.endIso), delta)),
    };
  }

  const anchor = isoToLocalDate(state.anchorIso);
  switch (state.mode) {
    case 'day':
      return {
        mode: 'day',
        anchorIso: localDateToIso(addDays(anchor, direction)),
      };
    case 'week':
      return {
        mode: 'week',
        anchorIso: localDateToIso(addDays(anchor, direction * 7)),
      };
    case 'month':
      return {
        mode: 'month',
        anchorIso: localDateToIso(addMonths(anchor, direction)),
      };
    case 'year': {
      // Move one FY window: shift anchor by 12 months (stays inside new FY).
      return {
        mode: 'year',
        anchorIso: localDateToIso(addMonths(anchor, direction * 12)),
      };
    }
    default: {
      const _exhaustive: never = state;
      return _exhaustive;
    }
  }
}

/**
 * Build state when user picks a mode from the dropdown.
 *
 * **Today-conscious:** day / week / month / year always anchor on `today`
 * (ignore any previous custom range or stepped anchor). So first open of that
 * mode is “this day / this Mon–Sun week / this month / this FY” around now.
 * Custom keeps previous custom bounds when valid; otherwise last 7 days ending today.
 * all_time has no dates.
 */
export function homePeriodStateForMode(
  mode: HomePeriodMode,
  options: {
    today?: Date;
    previous?: HomePeriodState;
    fyStartMonth?: number;
  } = {},
): HomePeriodState {
  const today = options.today ?? new Date();
  const todayIso = localDateToIso(today);

  switch (mode) {
    case 'all_time':
      return { mode: 'all_time' };
    case 'day':
    case 'week':
    case 'month':
    case 'year':
      // Always today — never reuse custom bounds or an old stepped anchor.
      return { mode, anchorIso: todayIso };
    case 'custom': {
      if (
        options.previous?.mode === 'custom' &&
        options.previous.startIso &&
        options.previous.endIso
      ) {
        try {
          const range = assertCustomRange(
            options.previous.startIso,
            options.previous.endIso,
          );
          return { mode: 'custom', ...range };
        } catch {
          // fall through to default custom window
        }
      }
      const end = todayIso;
      const start = localDateToIso(addDays(today, -6));
      return { mode: 'custom', startIso: start, endIso: end };
    }
    default: {
      const _exhaustive: never = mode;
      return _exhaustive;
    }
  }
}

/** Dropdown row titles (product copy). */
export function homePeriodModeTitle(mode: HomePeriodMode): string {
  switch (mode) {
    case 'day':
      return 'Day';
    case 'week':
      return 'Week';
    case 'month':
      return 'Month';
    case 'year':
      return 'Current financial year';
    case 'custom':
      return 'Custom range';
    case 'all_time':
      return 'All time';
    default: {
      const _exhaustive: never = mode;
      return _exhaustive;
    }
  }
}

/**
 * Concrete date for period labels — DRY via `formatIsoForDisplay`.
 * Weekday (` · Mon`) only when `withWeekday` is true (Day mode only).
 */
function formatPeriodDate(
  iso: string,
  dateDisplayFormat: DateDisplayFormat,
  withWeekday: boolean,
): string {
  return formatIsoForDisplay(iso, dateDisplayFormat, { withWeekday });
}

/**
 * Centre control label for the active window (uses profile date display format
 * for concrete dates).
 *
 * - **Day** — full display format **with** weekday (e.g. `01-Aug-2026 · Sat`)
 * - **Week / custom** — display format **without** weekday (ranges stay compact)
 * - **Month / FY / all time** — human English windows
 */
export function formatHomePeriodLabel(
  state: HomePeriodState,
  window: HomePeriodWindow,
  dateDisplayFormat: DateDisplayFormat,
  fyStartMonth: number = DEFAULT_FY_START_MONTH,
): string {
  if (!window.bounded || state.mode === 'all_time') {
    return 'All time';
  }

  const { startIso, endIso } = window;

  switch (state.mode) {
    case 'day':
      // Only place that shows weekday — same helper as DateField / rest of app.
      return formatPeriodDate(startIso, dateDisplayFormat, true);
    case 'week':
      // Mon–Sun inclusive (date-fns weekStartsOn: 1). No weekday suffix.
      return `${formatPeriodDate(startIso, dateDisplayFormat, false)} to ${formatPeriodDate(endIso, dateDisplayFormat, false)}`;
    case 'month': {
      const d = isoToLocalDate(startIso);
      return format(d, 'MMMM yyyy');
    }
    case 'year': {
      const fy = clampFyStartMonth(fyStartMonth);
      const start = isoToLocalDate(startIso);
      const end = isoToLocalDate(endIso);
      const startLabel = format(start, 'MMM yyyy');
      const endLabel = format(end, 'MMM yyyy');
      // Also show short FY tag when April-style books are common.
      void fy;
      return `${startLabel} to ${endLabel}`;
    }
    case 'custom':
      // No weekday — only Day mode shows it.
      if (startIso === endIso) {
        return formatPeriodDate(startIso, dateDisplayFormat, false);
      }
      return `${formatPeriodDate(startIso, dateDisplayFormat, false)} to ${formatPeriodDate(endIso, dateDisplayFormat, false)}`;
    default: {
      const _exhaustive: never = state;
      return _exhaustive;
    }
  }
}

export function homePeriodCanStep(state: HomePeriodState): boolean {
  return state.mode !== 'all_time';
}

/** Convenience: today’s ISO for callers that only need the string. */
export function homePeriodTodayIso(now: Date = new Date()): string {
  return todayIsoLocal(now);
}
