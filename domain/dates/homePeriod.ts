/**
 * Home period date windows (PRD §11.3) — date-fns only, civil calendar.
 * Week starts Monday. Year follows FY start month (default April = 4).
 */

import {
  endOfMonth,
  endOfWeek,
  startOfMonth,
  startOfWeek,
} from 'date-fns';

import { localDateToIso } from './calendarDate';

export type HomePeriodKey = 'day' | 'week' | 'month' | 'year';

export type HomePeriodRange = {
  /** Inclusive ISO YYYY-MM-DD */
  startIso: string;
  /** Inclusive ISO YYYY-MM-DD */
  endIso: string;
};

const DEFAULT_FY_START_MONTH = 4; // April

/**
 * Inclusive ISO date range for the selected Home period.
 * `fyStartMonth` is 1–12 (April = 4).
 */
export function homePeriodRange(
  key: HomePeriodKey,
  now: Date = new Date(),
  fyStartMonth: number = DEFAULT_FY_START_MONTH,
): HomePeriodRange {
  const fyMonth = Math.min(12, Math.max(1, Math.trunc(fyStartMonth) || DEFAULT_FY_START_MONTH));

  switch (key) {
    case 'day': {
      const iso = localDateToIso(now);
      return { startIso: iso, endIso: iso };
    }
    case 'week': {
      const start = startOfWeek(now, { weekStartsOn: 1 });
      const end = endOfWeek(now, { weekStartsOn: 1 });
      return {
        startIso: localDateToIso(start),
        endIso: localDateToIso(end),
      };
    }
    case 'month': {
      return {
        startIso: localDateToIso(startOfMonth(now)),
        endIso: localDateToIso(endOfMonth(now)),
      };
    }
    case 'year': {
      const calendarMonth = now.getMonth() + 1;
      const calendarYear = now.getFullYear();
      const fyStartYear =
        calendarMonth >= fyMonth ? calendarYear : calendarYear - 1;
      const start = new Date(fyStartYear, fyMonth - 1, 1);
      // Day 0 of next FY month = last day of FY.
      const end = new Date(fyStartYear + 1, fyMonth - 1, 0);
      return {
        startIso: localDateToIso(start),
        endIso: localDateToIso(end),
      };
    }
    default: {
      const _exhaustive: never = key;
      return _exhaustive;
    }
  }
}

/** Filter helper — ISO dates compare lexicographically. */
export function isoDateInInclusiveRange(
  isoDate: string,
  startIso: string,
  endIso: string,
): boolean {
  return isoDate >= startIso && isoDate <= endIso;
}
