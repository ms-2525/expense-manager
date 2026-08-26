import {
  formatIsoForDisplay,
  formatIsoRangeForDisplay,
  type DateDisplayFormat,
} from '@/domain/dates';

import type { BudgetGrain } from '../domain';

/**
 * Grain ‹ › date line. Settings format.
 * Day = single date with weekday (`20-08-2026 · Thu`) — same as Settings
 * preview / Home Day. Other grains stay compact `to` ranges, no weekday.
 */
export function budgetPeriodRangeCopy(
  startIso: string,
  endIso: string,
  dateFormat: DateDisplayFormat,
  grain: BudgetGrain,
): string {
  if (grain === 'day') {
    return formatIsoForDisplay(startIso, dateFormat, { withWeekday: true });
  }
  return formatIsoRangeForDisplay(startIso, endIso, dateFormat);
}
