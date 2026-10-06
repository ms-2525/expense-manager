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
  formatYearMonthLabel,
  isoToLocalDate,
  localDateToIso,
  pad2,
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

/**
 * FY start calendar year for a civil month (`YYYY-MM`).
 * E.g. April FY: 2026-03 → 2025; 2026-04 → 2026.
 */
export function fyStartYearFromYearMonth(
  yearMonth: string,
  fyStartMonth: number = DEFAULT_FY_START_MONTH,
): number {
  const parts = yearMonth.split('-');
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  if (
    !Number.isFinite(year) ||
    !Number.isFinite(month) ||
    month < 1 ||
    month > 12
  ) {
    return Number.isFinite(year) ? year : new Date().getFullYear();
  }
  const fy = clampFyStartMonth(fyStartMonth);
  return month >= fy ? year : year - 1;
}

/** Same rule as {@link fyStartYearFromYearMonth} for calendar parts (month 1–12). */
export function fyStartYearFromParts(
  year: number,
  month: number,
  fyStartMonth: number = DEFAULT_FY_START_MONTH,
): number {
  return fyStartYearFromYearMonth(`${year}-${pad2(month)}`, fyStartMonth);
}

/** Label like `Apr 2025 to Mar 2026` for the FY that starts in `fyStartYear`. */
export function formatFinancialYearLabel(
  fyStartYear: number,
  fyStartMonth: number = DEFAULT_FY_START_MONTH,
): string {
  const fy = clampFyStartMonth(fyStartMonth);
  const start = new Date(fyStartYear, fy - 1, 1);
  const end = new Date(fyStartYear + 1, fy - 1, 0);
  return `${format(start, 'MMM yyyy')} to ${format(end, 'MMM yyyy')}`;
}

/**
 * Distinct FY start years that contain any of the given months, newest first.
 */
export function listFyStartYearsFromYearMonths(
  yearMonths: readonly string[],
  fyStartMonth: number = DEFAULT_FY_START_MONTH,
): number[] {
  const years = new Set<number>();
  for (const ym of yearMonths) {
    years.add(fyStartYearFromYearMonth(ym, fyStartMonth));
  }
  return [...years].sort((a, b) => b - a);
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
    case 'month':
      return formatYearMonthLabel(startIso.slice(0, 7));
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

/**
 * Inclusive civil-date span where books exist: opening-as-of dates + transaction
 * dates. Steppers and custom pickers must not leave this span.
 *
 * - Empty books → today only.
 * - Back: earliest opening or transaction date.
 * - Front: latest opening/transaction date, never past `todayIso` (no empty future).
 */
export type HomePeriodDataBounds = {
  minIso: string;
  maxIso: string;
};

/**
 * Resolve navigable period bounds from account openings + transaction dates.
 */
export function resolveHomePeriodDataBounds(input: {
  openingAsOfDates: readonly string[];
  transactionDates: readonly string[];
  todayIso: string;
}): HomePeriodDataBounds {
  const { todayIso } = input;
  let min: string | null = null;
  let maxData: string | null = null;

  for (const raw of [
    ...input.openingAsOfDates,
    ...input.transactionDates,
  ]) {
    if (!raw || raw.length < 10) continue;
    if (min == null || raw < min) min = raw;
    if (maxData == null || raw > maxData) maxData = raw;
  }

  if (min == null || maxData == null) {
    return { minIso: todayIso, maxIso: todayIso };
  }

  // Never navigate into empty future past today; data-only when books end earlier.
  const maxIso = maxData > todayIso ? todayIso : maxData;
  if (maxIso < min) {
    return { minIso: todayIso, maxIso: todayIso };
  }
  return { minIso: min, maxIso: maxIso };
}

/** True when a bounded window shares at least one day with the data span. */
export function homePeriodWindowOverlapsBounds(
  window: HomePeriodWindow,
  bounds: HomePeriodDataBounds,
): boolean {
  if (!window.bounded) return true;
  return window.startIso <= bounds.maxIso && window.endIso >= bounds.minIso;
}

function reanchorHomePeriod(
  state: HomePeriodState,
  anchorIso: string,
): HomePeriodState {
  if (state.mode === 'all_time') return state;
  if (state.mode === 'custom') {
    const span = customRangeDayCount(state.startIso, state.endIso);
    // Place a same-length window ending at anchor (clamped by caller).
    const endIso = anchorIso;
    const startIso = localDateToIso(
      addDays(isoToLocalDate(endIso), -(span - 1)),
    );
    return { mode: 'custom', startIso, endIso };
  }
  return { mode: state.mode, anchorIso };
}

/**
 * If the active window sits entirely outside books, snap to the nearest
 * in-bounds window (anchor on min or max data day).
 */
export function clampHomePeriodStateToBounds(
  state: HomePeriodState,
  bounds: HomePeriodDataBounds,
  fyStartMonth: number = DEFAULT_FY_START_MONTH,
): HomePeriodState {
  if (state.mode === 'all_time') return state;

  if (state.mode === 'custom') {
    let start = state.startIso;
    let end = state.endIso;
    if (start > end) {
      const t = start;
      start = end;
      end = t;
    }
    if (start < bounds.minIso) start = bounds.minIso;
    if (end > bounds.maxIso) end = bounds.maxIso;
    if (start > end) {
      start = bounds.minIso;
      end = bounds.maxIso;
    }
    // Honour max custom span after clamp.
    try {
      return { mode: 'custom', ...assertCustomRange(start, end) };
    } catch {
      // Span too long after expanding — pin to max end, pull start back ≤360.
      const cappedStart = localDateToIso(
        addDays(isoToLocalDate(end), -(MAX_CUSTOM_SPAN_DAYS - 1)),
      );
      const startIso = cappedStart < bounds.minIso ? bounds.minIso : cappedStart;
      return { mode: 'custom', startIso, endIso: end };
    }
  }

  const window = resolveHomePeriodWindow(state, fyStartMonth);
  if (!window.bounded) return state;
  if (homePeriodWindowOverlapsBounds(window, bounds)) return state;

  // Entirely after data → land on last data day; entirely before → first.
  if (window.startIso > bounds.maxIso) {
    return reanchorHomePeriod(state, bounds.maxIso);
  }
  if (window.endIso < bounds.minIso) {
    return reanchorHomePeriod(state, bounds.minIso);
  }
  return state;
}

/**
 * Cold-start snap: dated modes (day/week/month/year) jump forward to the
 * latest books day when the saved window ends before it. Custom/all_time
 * untouched. Caller still runs `clampHomePeriodStateToBounds` after.
 */
export function snapHomePeriodToLatestData(
  state: HomePeriodState,
  bounds: HomePeriodDataBounds,
  fyStartMonth: number = DEFAULT_FY_START_MONTH,
): HomePeriodState {
  if (state.mode === 'all_time' || state.mode === 'custom') return state;
  const window = resolveHomePeriodWindow(state, fyStartMonth);
  if (!window.bounded) return state;
  if (window.endIso >= bounds.maxIso) return state;
  switch (state.mode) {
    case 'day':
      return { mode: 'day', anchorIso: bounds.maxIso };
    case 'week':
      return { mode: 'week', anchorIso: bounds.maxIso };
    case 'month':
      return { mode: 'month', anchorIso: bounds.maxIso };
    case 'year':
      return { mode: 'year', anchorIso: bounds.maxIso };
    default: {
      const _exhaustive: never = state;
      return _exhaustive;
    }
  }
}

/**
 * Step one unit if the resulting window still overlaps books; otherwise no-op.
 */
export function stepHomePeriodWithinBounds(
  state: HomePeriodState,
  direction: 1 | -1,
  bounds: HomePeriodDataBounds,
  fyStartMonth: number = DEFAULT_FY_START_MONTH,
): HomePeriodState {
  if (state.mode === 'all_time') return state;
  const next = stepHomePeriod(state, direction, fyStartMonth);
  const window = resolveHomePeriodWindow(next, fyStartMonth);
  if (homePeriodWindowOverlapsBounds(window, bounds)) return next;
  return state;
}

/** Whether ‹ / › can move without leaving the data span. */
export function homePeriodCanStepInDirection(
  state: HomePeriodState,
  direction: 1 | -1,
  bounds: HomePeriodDataBounds,
  fyStartMonth: number = DEFAULT_FY_START_MONTH,
): boolean {
  if (!homePeriodCanStep(state)) return false;
  const next = stepHomePeriodWithinBounds(
    state,
    direction,
    bounds,
    fyStartMonth,
  );
  if (state.mode === 'custom' && next.mode === 'custom') {
    return next.startIso !== state.startIso || next.endIso !== state.endIso;
  }
  if (
    state.mode !== 'all_time' &&
    state.mode !== 'custom' &&
    next.mode === state.mode
  ) {
    return next.anchorIso !== state.anchorIso;
  }
  return next !== state;
}
