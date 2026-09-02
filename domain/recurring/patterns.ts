/**
 * Recurring schedule patterns (PRD §13.2).
 * Pure date-fns math — no SQLite, no React.
 *
 * Weekday encoding (PRD §27.13): 0 = Monday … 6 = Sunday.
 * date-fns getDay: 0 = Sunday … 6 = Saturday — convert at the boundary.
 */

import {
  addDays,
  addMonths,
  addYears,
  format,
  getDay,
  getDaysInMonth,
  isValid,
  parse,
} from 'date-fns';

import { assertIsoDate, parseIsoDate } from '@/domain/dates';

export const RECURRING_PATTERNS = [
  'daily',
  'weekly_once',
  'weekly_multi',
  'monthly_once',
  'annually_once',
] as const;

export type RecurringPattern = (typeof RECURRING_PATTERNS)[number];

export const CATCH_UP_CANDIDATE_CAP = 24;

/** PRD weekday: 0=Mon … 6=Sun. */
export type PrdWeekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

const PARSE_REF = new Date(2000, 0, 1, 12, 0, 0, 0);

const WEEKDAY_LABELS = [
  'Mon',
  'Tue',
  'Wed',
  'Thu',
  'Fri',
  'Sat',
  'Sun',
] as const;

export function isRecurringPattern(value: string): value is RecurringPattern {
  return (RECURRING_PATTERNS as readonly string[]).includes(value);
}

export function prdWeekdayLabel(day: number): string {
  if (day < 0 || day > 6) return '?';
  return WEEKDAY_LABELS[day]!;
}

/** date-fns getDay (0=Sun) → PRD (0=Mon). */
export function dateFnsDayToPrd(dateFnsDay: number): PrdWeekday {
  return ((dateFnsDay + 6) % 7) as PrdWeekday;
}

/** PRD (0=Mon) → date-fns getDay (0=Sun). */
export function prdDayToDateFns(prd: number): number {
  return (prd + 1) % 7;
}

export function prdWeekdayFromIso(iso: string): PrdWeekday {
  return dateFnsDayToPrd(getDay(dateFromIso(iso)));
}

/** Bit0=Mon … bit6=Sun. */
export function weekdayMaskHas(mask: number, prdWeekday: number): boolean {
  if (!Number.isInteger(mask) || mask < 0) return false;
  if (prdWeekday < 0 || prdWeekday > 6) return false;
  return (mask & (1 << prdWeekday)) !== 0;
}

export function setWeekdayMaskBit(mask: number, prdWeekday: number, on: boolean): number {
  if (prdWeekday < 0 || prdWeekday > 6) return mask;
  const bit = 1 << prdWeekday;
  return on ? mask | bit : mask & ~bit;
}

export function weekdaysFromMask(mask: number): PrdWeekday[] {
  const days: PrdWeekday[] = [];
  for (let d = 0; d <= 6; d++) {
    if (weekdayMaskHas(mask, d)) days.push(d as PrdWeekday);
  }
  return days;
}

function dateFromIso(iso: string): Date {
  assertIsoDate(iso);
  const d = parse(iso, 'yyyy-MM-dd', PARSE_REF);
  if (!isValid(d)) {
    throw new Error(`Invalid ISO date: ${iso}`);
  }
  return d;
}

function isoFromDate(d: Date): string {
  return format(d, 'yyyy-MM-dd');
}

/** Clamp preferred day-of-month into a real civil day (31 → last day of short months). */
export function clampMonthDay(year: number, month: number, preferredDay: number): number {
  const dim = getDaysInMonth(new Date(year, month - 1, 1));
  return Math.min(Math.max(1, preferredDay), dim);
}

export type RecurringScheduleConfig = {
  pattern: RecurringPattern;
  /** weekly_once: 0=Mon … 6=Sun */
  weeklyWeekday?: number | null;
  /** weekly_multi: bitmask Mon–Sun */
  weeklyDaysMask?: number | null;
  /** monthly_once: 1–31 */
  monthDay?: number | null;
  /** annually_once: month 1–12 */
  annualMonth?: number | null;
  /** annually_once: day 1–31 (clamped) */
  annualDay?: number | null;
};

/**
 * First occurrence on or after `fromIso` (inclusive) for this pattern.
 * Returns null when config is incomplete / invalid.
 */
export function firstOccurrenceOnOrAfter(
  fromIso: string,
  config: RecurringScheduleConfig,
): string | null {
  assertIsoDate(fromIso);
  const from = dateFromIso(fromIso);

  switch (config.pattern) {
    case 'daily':
      return fromIso;

    case 'weekly_once': {
      const target = config.weeklyWeekday;
      if (target == null || target < 0 || target > 6) return null;
      for (let i = 0; i < 7; i++) {
        const d = addDays(from, i);
        if (dateFnsDayToPrd(getDay(d)) === target) {
          return isoFromDate(d);
        }
      }
      return null;
    }

    case 'weekly_multi': {
      const mask = config.weeklyDaysMask ?? 0;
      if (mask === 0) return null;
      for (let i = 0; i < 7; i++) {
        const d = addDays(from, i);
        if (weekdayMaskHas(mask, dateFnsDayToPrd(getDay(d)))) {
          return isoFromDate(d);
        }
      }
      return null;
    }

    case 'monthly_once': {
      const day = config.monthDay;
      if (day == null || day < 1 || day > 31) return null;
      const parts = parseIsoDate(fromIso);
      // Try this month, then next months until we land on/after from.
      for (let m = 0; m < 24; m++) {
        const base = addMonths(new Date(parts.year, parts.month - 1, 1), m);
        const y = base.getFullYear();
        const mo = base.getMonth() + 1;
        const clamped = clampMonthDay(y, mo, day);
        const candidate = `${y}-${String(mo).padStart(2, '0')}-${String(clamped).padStart(2, '0')}`;
        if (candidate >= fromIso) return candidate;
      }
      return null;
    }

    case 'annually_once': {
      const month = config.annualMonth;
      const day = config.annualDay;
      if (month == null || month < 1 || month > 12) return null;
      if (day == null || day < 1 || day > 31) return null;
      const parts = parseIsoDate(fromIso);
      for (let y = parts.year; y <= parts.year + 5; y++) {
        const clamped = clampMonthDay(y, month, day);
        const candidate = `${y}-${String(month).padStart(2, '0')}-${String(clamped).padStart(2, '0')}`;
        if (candidate >= fromIso) return candidate;
      }
      return null;
    }

    default: {
      const _exhaustive: never = config.pattern;
      return _exhaustive;
    }
  }
}

/**
 * Strictly next occurrence after `afterIso` (exclusive).
 */
export function nextOccurrenceAfter(
  afterIso: string,
  config: RecurringScheduleConfig,
): string | null {
  assertIsoDate(afterIso);
  const dayAfter = isoFromDate(addDays(dateFromIso(afterIso), 1));
  return firstOccurrenceOnOrAfter(dayAfter, config);
}

/**
 * Last occurrence on or before `toIso` (inclusive) for this pattern.
 * Returns null when config is incomplete / invalid.
 * Does not apply start_date — callers clamp with lastScheduledOccurrence.
 */
export function lastOccurrenceOnOrBefore(
  toIso: string,
  config: RecurringScheduleConfig,
): string | null {
  assertIsoDate(toIso);
  const to = dateFromIso(toIso);

  switch (config.pattern) {
    case 'daily':
      return toIso;

    case 'weekly_once': {
      const target = config.weeklyWeekday;
      if (target == null || target < 0 || target > 6) return null;
      for (let i = 0; i < 7; i++) {
        const d = addDays(to, -i);
        if (dateFnsDayToPrd(getDay(d)) === target) {
          return isoFromDate(d);
        }
      }
      return null;
    }

    case 'weekly_multi': {
      const mask = config.weeklyDaysMask ?? 0;
      if (mask === 0) return null;
      for (let i = 0; i < 7; i++) {
        const d = addDays(to, -i);
        if (weekdayMaskHas(mask, dateFnsDayToPrd(getDay(d)))) {
          return isoFromDate(d);
        }
      }
      return null;
    }

    case 'monthly_once': {
      const day = config.monthDay;
      if (day == null || day < 1 || day > 31) return null;
      const parts = parseIsoDate(toIso);
      for (let m = 0; m < 24; m++) {
        const base = addMonths(new Date(parts.year, parts.month - 1, 1), -m);
        const y = base.getFullYear();
        const mo = base.getMonth() + 1;
        const clamped = clampMonthDay(y, mo, day);
        const candidate = `${y}-${String(mo).padStart(2, '0')}-${String(clamped).padStart(2, '0')}`;
        if (candidate <= toIso) return candidate;
      }
      return null;
    }

    case 'annually_once': {
      const month = config.annualMonth;
      const day = config.annualDay;
      if (month == null || month < 1 || month > 12) return null;
      if (day == null || day < 1 || day > 31) return null;
      const parts = parseIsoDate(toIso);
      for (let y = parts.year; y >= parts.year - 5; y--) {
        const clamped = clampMonthDay(y, month, day);
        const candidate = `${y}-${String(month).padStart(2, '0')}-${String(clamped).padStart(2, '0')}`;
        if (candidate <= toIso) return candidate;
      }
      return null;
    }

    default: {
      const _exhaustive: never = config.pattern;
      return _exhaustive;
    }
  }
}

/**
 * Whether `iso` is a valid occurrence date for the pattern
 * (e.g. monthly day-31 lands on last day of short months).
 */
export function isOccurrenceDate(
  iso: string,
  config: RecurringScheduleConfig,
): boolean {
  const first = firstOccurrenceOnOrAfter(iso, config);
  return first === iso;
}
