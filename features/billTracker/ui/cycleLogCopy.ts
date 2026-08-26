/**
 * Tracker cycle log chrome copy — period title matches ledger statement /
 * CardsCycleCard; Fully paid heading carries the tick date when on.
 */

import {
  formatIsoForDisplay,
  formatLastTxnIsoForDisplay,
  type DateDisplayFormat,
} from '@/domain/dates';
import { formatPeriodRangeLabel } from '@/ui/cards/cardsCopy';

export function billTrackerCycleLogTitle(
  periodStartIso: string | null | undefined,
  periodEndIso: string | null | undefined,
  dateFormat: DateDisplayFormat,
): string {
  if (periodStartIso && periodEndIso) {
    return formatPeriodRangeLabel(periodStartIso, periodEndIso, dateFormat);
  }
  if (periodEndIso) {
    return formatIsoForDisplay(periodEndIso, dateFormat, {
      withWeekday: false,
    });
  }
  return 'Statement';
}

/**
 * Tick-on date sits in the heading (purple). Maths-paid with toggle off
 * has no date.
 */
export function fullyPaidHeaderParts(
  ticked: boolean,
  paidTickedOnIso: string | null,
  dateFormat: DateDisplayFormat,
): { label: string; date: string | null } {
  if (!ticked || paidTickedOnIso == null) {
    return { label: 'Fully paid', date: null };
  }
  return {
    label: 'Fully paid',
    date: formatLastTxnIsoForDisplay(paidTickedOnIso, dateFormat),
  };
}
