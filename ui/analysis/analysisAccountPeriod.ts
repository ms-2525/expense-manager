/**
 * Analysis account chip → period field.
 * Credit card with a billing day: custom = that card's statement cycle
 * containing the period-field **start**. All accounts / non-card / card with
 * no billing day: month grain. Cycle custom keeps ‹ › (previous / next cycle).
 */

import { ANALYSIS_PERIOD_OFFSET_MAX, type AnalysisGrain } from '@/domain/analysis';
import {
  isStatementCycleWindow,
  shiftStatementCycleWindow,
  statementCycleWindowForDate,
} from '@/domain/dates';

export type AnalysisAccountPeriodFields = {
  grain: AnalysisGrain;
  customStartIso: string | null;
  customEndIso: string | null;
  periodOffset: number;
  periodCount: number;
};

export function isCreditCardCycleAccount(account: {
  isCreditCard: boolean;
  billingCycleDay: number | null;
} | null): account is { isCreditCard: true; billingCycleDay: number } {
  return (
    account != null &&
    account.isCreditCard === true &&
    account.billingCycleDay != null &&
    Number.isInteger(account.billingCycleDay) &&
    account.billingCycleDay >= 1 &&
    account.billingCycleDay <= 31
  );
}

export function analysisPeriodAfterAccountFilter(args: {
  account: { isCreditCard: boolean; billingCycleDay: number | null } | null;
  /** Date inside the period on the field (newest period **start**). */
  anchorIso: string;
  grain: AnalysisGrain;
  periodOffset: number;
  periodCount: number;
  isCustom: boolean;
  savedMonthPeriodOffset: number | null;
}): {
  period: AnalysisAccountPeriodFields;
  savedMonthPeriodOffset: number | null;
} {
  if (isCreditCardCycleAccount(args.account)) {
    const cycle = statementCycleWindowForDate(
      args.anchorIso,
      args.account.billingCycleDay,
    );
    const saved =
      args.savedMonthPeriodOffset != null
        ? args.savedMonthPeriodOffset
        : !args.isCustom && args.grain === 'month'
          ? args.periodOffset
          : null;
    return {
      period: {
        grain: args.grain,
        customStartIso: cycle.startIso,
        customEndIso: cycle.endIso,
        periodOffset: 0,
        periodCount: 1,
      },
      savedMonthPeriodOffset: saved,
    };
  }

  const periodOffset =
    args.savedMonthPeriodOffset != null
      ? args.savedMonthPeriodOffset
      : !args.isCustom && args.grain === 'month'
        ? args.periodOffset
        : 0;

  return {
    period: {
      grain: 'month',
      customStartIso: null,
      customEndIso: null,
      periodOffset,
      periodCount: args.periodCount,
    },
    savedMonthPeriodOffset: null,
  };
}

export function isCreditCardStatementCyclePeriod(args: {
  account: { isCreditCard: boolean; billingCycleDay: number | null } | null;
  customStartIso: string | null;
  customEndIso: string | null;
}): args is {
  account: { isCreditCard: true; billingCycleDay: number };
  customStartIso: string;
  customEndIso: string;
} {
  return (
    isCreditCardCycleAccount(args.account) &&
    args.customStartIso != null &&
    args.customEndIso != null &&
    isStatementCycleWindow(
      args.customStartIso,
      args.customEndIso,
      args.account.billingCycleDay,
    )
  );
}

export function statementCycleStepAvailability(args: {
  startIso: string;
  endIso: string;
  billingCycleDay: number;
  asOfIso: string;
}): { canOlder: boolean; canNewer: boolean } {
  const shiftArgs = {
    startIso: args.startIso,
    endIso: args.endIso,
    billingCycleDay: args.billingCycleDay,
    asOfIso: args.asOfIso,
    maxOlderMonths: ANALYSIS_PERIOD_OFFSET_MAX,
  };
  return {
    canOlder: shiftStatementCycleWindow({ ...shiftArgs, dir: 1 }) != null,
    canNewer: shiftStatementCycleWindow({ ...shiftArgs, dir: -1 }) != null,
  };
}

export function shiftedStatementCyclePeriod(
  startIso: string,
  endIso: string,
  billingCycleDay: number,
  dir: 1 | -1,
  asOfIso: string,
): { startIso: string; endIso: string } | null {
  return shiftStatementCycleWindow({
    startIso,
    endIso,
    billingCycleDay,
    dir,
    asOfIso,
    maxOlderMonths: ANALYSIS_PERIOD_OFFSET_MAX,
  });
}
