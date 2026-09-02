/**
 * Last scheduled occurrence on or before end_date, and whether that
 * date has been crossed (list “Ended”). Pure — no SQLite / React.
 *
 * Monthly 22 with end 25 → last due is the 22nd on or before the 25th.
 * Monthly 22 with end 20 → last due is the previous month’s 22nd
 * (this month’s 22nd is after the end date).
 */

import { assertIsoDate } from '@/domain/dates';

import {
  lastOccurrenceOnOrBefore,
  type RecurringScheduleConfig,
} from './patterns';

export function lastScheduledOccurrence(args: {
  startDate: string;
  endDate: string | null;
  config: RecurringScheduleConfig;
}): string | null {
  if (args.endDate == null || args.endDate === '') return null;
  assertIsoDate(args.startDate);
  assertIsoDate(args.endDate);
  const last = lastOccurrenceOnOrBefore(args.endDate, args.config);
  if (last == null) return null;
  if (last < args.startDate) return null;
  return last;
}

/**
 * Schedule is finished: last due on or before end_date has been crossed
 * (`today > last`). The last due day itself is still Active (catch-up
 * can still offer it). No occurrence in [start, end] → ended.
 * No end date → never ended. Pause is a separate flag (UI).
 */
export function recurringScheduleHasEnded(args: {
  startDate: string;
  endDate: string | null;
  config: RecurringScheduleConfig;
  todayIso: string;
}): boolean {
  if (args.endDate == null || args.endDate === '') return false;
  assertIsoDate(args.todayIso);
  const last = lastScheduledOccurrence(args);
  if (last == null) return true;
  return args.todayIso > last;
}
