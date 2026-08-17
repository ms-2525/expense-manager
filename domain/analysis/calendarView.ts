/**
 * Cash-flow calendar presentation — type vs cash-flow metric view.
 * Pure: no React / storage. Cell amounts stay full digits (no k/L/Cr).
 */

import { inclusiveRangeForYearMonth, pad2 } from '@/domain/dates';
import {
  formatMinorAmountDense,
  formatMinorAmountPlainDense,
  type AmountDisplayFormat,
} from '@/domain/money';

import type { CalendarDayCell } from './aggregation';
import {
  analysisDateInRange,
  analysisLineAggregateCashflowMinor,
  analysisLineCashflowMinor,
  analysisLineMatchesFlow,
  type AnalysisLine,
} from './lines';

export const CALENDAR_METRIC_VIEWS = ['type', 'cashflow'] as const;
export type CalendarMetricView = (typeof CALENDAR_METRIC_VIEWS)[number];

/** Default on the cash-flow calendar page. */
export const DEFAULT_CALENDAR_METRIC_VIEW: CalendarMetricView = 'type';

/** Phrase for empty-state / month subtitle (not chip labels). */
export function calendarMetricKindPhrase(view: CalendarMetricView): string {
  return view === 'type' ? 'income, expense or investment' : 'cash flow';
}

export type CalendarCellLineKey =
  | 'income'
  | 'expense'
  | 'investment'
  | 'inflow'
  | 'outflow';

/** Summary-chip keys — line keys plus cash-flow Net. */
export type CalendarSummaryKey = CalendarCellLineKey | 'net';

export type CalendarCellLine = {
  key: CalendarCellLineKey;
  signedMinor: number;
};

export type CalendarMonthTotals = {
  view: CalendarMetricView;
  activeDays: number;
  /** Type view — cash-flow-signed I / E / Inv. */
  incomeMinor: number;
  expenseMinor: number;
  investmentMinor: number;
  /** Cash-flow view. */
  inflowMinor: number;
  outflowMinor: number;
  netMinor: number;
};

/** Type KPI matrix breakdown: Inflow / Outflow / Net + counts. */
export type CalendarTypeKpiKey = 'income' | 'expense' | 'investment';

export type CalendarTypeKpi = {
  key: CalendarTypeKpiKey;
  inflowMinor: number;
  outflowMinor: number;
  netMinor: number;
  count: number;
  inflowCount: number;
  outflowCount: number;
};

const TYPE_KPI_KEYS: readonly CalendarTypeKpiKey[] = [
  'income',
  'expense',
  'investment',
];

function emptyTypeKpi(key: CalendarTypeKpiKey): CalendarTypeKpi {
  return {
    key,
    inflowMinor: 0,
    outflowMinor: 0,
    netMinor: 0,
    count: 0,
    inflowCount: 0,
    outflowCount: 0,
  };
}

const emptyMonthTotals = (
  view: CalendarMetricView,
): CalendarMonthTotals => ({
  view,
  activeDays: 0,
  incomeMinor: 0,
  expenseMinor: 0,
  investmentMinor: 0,
  inflowMinor: 0,
  outflowMinor: 0,
  netMinor: 0,
});

export function calendarCellLines(
  cell: CalendarDayCell,
  view: CalendarMetricView,
): CalendarCellLine[] {
  if (cell.isEmpty) return [];
  if (view === 'cashflow') {
    const lines: CalendarCellLine[] = [];
    if (cell.inflowMinor > 0) {
      lines.push({ key: 'inflow', signedMinor: cell.inflowMinor });
    }
    if (cell.outflowMinor > 0) {
      lines.push({ key: 'outflow', signedMinor: -cell.outflowMinor });
    }
    return lines;
  }
  const lines: CalendarCellLine[] = [];
  if (cell.incomeMinor !== 0) {
    lines.push({ key: 'income', signedMinor: cell.incomeMinor });
  }
  if (cell.expenseMinor !== 0) {
    lines.push({ key: 'expense', signedMinor: cell.expenseMinor });
  }
  if (cell.investmentMinor !== 0) {
    lines.push({ key: 'investment', signedMinor: cell.investmentMinor });
  }
  return lines;
}

export function calendarCellHasActivity(
  cell: CalendarDayCell,
  view: CalendarMetricView,
): boolean {
  return calendarCellLines(cell, view).length > 0;
}

/** Net used for cell wash / left stripe in the active view. */
export function calendarCellNetMinor(
  cell: CalendarDayCell,
  view: CalendarMetricView,
): number {
  if (view === 'cashflow') return cell.netMinor;
  return cell.incomeMinor + cell.expenseMinor + cell.investmentMinor;
}

export function sumCalendarMonth(
  calCells: readonly CalendarDayCell[],
  view: CalendarMetricView,
): CalendarMonthTotals {
  const totals = emptyMonthTotals(view);
  for (const cell of calCells) {
    if (cell.isEmpty) continue;
    if (calendarCellHasActivity(cell, view)) totals.activeDays += 1;
    totals.incomeMinor += cell.incomeMinor;
    totals.expenseMinor += cell.expenseMinor;
    totals.investmentMinor += cell.investmentMinor;
    totals.inflowMinor += cell.inflowMinor;
    totals.outflowMinor += cell.outflowMinor;
    totals.netMinor += cell.netMinor;
  }
  return totals;
}

/**
 * Month KPI fold for the Type matrix — one column per reporting flow.
 * Inflow / outflow split the same aggregate cash-flow the grid uses.
 */
export function sumCalendarTypeKpis(
  lines: readonly AnalysisLine[],
  opts: { year: number; month: number },
): Record<CalendarTypeKpiKey, CalendarTypeKpi> {
  const result: Record<CalendarTypeKpiKey, CalendarTypeKpi> = {
    income: emptyTypeKpi('income'),
    expense: emptyTypeKpi('expense'),
    investment: emptyTypeKpi('investment'),
  };
  for (const key of TYPE_KPI_KEYS) {
    const matching = filterCalendarLinesForSummary(lines, {
      year: opts.year,
      month: opts.month,
      accountId: null,
      key,
    });
    const kpi = result[key];
    for (const line of matching) {
      const signed = analysisLineAggregateCashflowMinor(line);
      kpi.count += 1;
      kpi.netMinor += signed;
      if (signed > 0) {
        kpi.inflowMinor += signed;
        kpi.inflowCount += 1;
      } else if (signed < 0) {
        kpi.outflowMinor += -signed;
        kpi.outflowCount += 1;
      }
    }
  }
  return result;
}

export function monthHasCalendarActivity(
  totals: CalendarMonthTotals,
): boolean {
  if (totals.view === 'cashflow') {
    return totals.inflowMinor > 0 || totals.outflowMinor > 0;
  }
  return (
    totals.incomeMinor !== 0 ||
    totals.expenseMinor !== 0 ||
    totals.investmentMinor !== 0
  );
}

/**
 * Signed day-cell text. Portrait drops grouping commas so 7 columns fit;
 * landscape uses the user's Settings amount format.
 */
/**
 * Month drill for a summary chip. Type keys use reporting flow (transfers
 * never match). Cash-flow keys use {@link analysisLineCashflowMinor}
 * (portfolio zeros transfers). Same month window as the calendar grid.
 */
export function filterCalendarLinesForSummary(
  lines: readonly AnalysisLine[],
  opts: {
    year: number;
    month: number;
    accountId: string | null;
    key: CalendarSummaryKey;
  },
): AnalysisLine[] {
  const yearMonth = `${String(opts.year).padStart(4, '0')}-${pad2(opts.month)}`;
  const range = inclusiveRangeForYearMonth(yearMonth);
  if (!range) return [];

  return lines.filter((line) => {
    if (
      !analysisDateInRange(line.transactionDate, range.startIso, range.endIso)
    ) {
      return false;
    }
    if (
      opts.key === 'income' ||
      opts.key === 'expense' ||
      opts.key === 'investment'
    ) {
      return (
        analysisLineMatchesFlow(line, opts.key) &&
        analysisLineAggregateCashflowMinor(line) !== 0
      );
    }
    const signed = analysisLineCashflowMinor(line, opts.accountId);
    if (opts.key === 'inflow') return signed > 0;
    if (opts.key === 'outflow') return signed < 0;
    return signed !== 0;
  });
}

export function formatCalendarCellAmount(
  signedMinor: number,
  opts: {
    grouping: boolean;
    amountDisplayFormat: AmountDisplayFormat;
  },
): string {
  if (signedMinor === 0) return '0';
  const body = opts.grouping
    ? formatMinorAmountDense(signedMinor, opts.amountDisplayFormat)
    : formatMinorAmountPlainDense(signedMinor);
  return signedMinor > 0 ? `+${body}` : `-${body}`;
}
