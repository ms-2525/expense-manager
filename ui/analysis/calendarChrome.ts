/**
 * Cash-flow calendar washes, line colours, and month summary chips.
 * Washes are stronger than global moneyFlow.soft so activity days do not
 * look empty. Investments report pills are a different chrome — do not merge.
 */

import type {
  CalendarCellLineKey,
  CalendarMetricView,
  CalendarMonthTotals,
  CalendarSummaryKey,
  CalendarTypeKpi,
  CalendarTypeKpiKey,
} from '@/domain/analysis';
import {
  formatMoneyMinor,
  type AmountDisplayFormat,
} from '@/domain/money';
import { colors, moneyFlow } from '@/ui/theme/tokens';

export const CALENDAR_INFLOW_SOFT = 'rgba(61, 222, 122, 0.26)';
export const CALENDAR_OUTFLOW_SOFT = 'rgba(255, 122, 138, 0.28)';
/** Same orange as `accentOrange`, at calendar-wash strength (not 16% Settings soft). */
export const CALENDAR_INVEST_SOFT = 'rgba(246, 128, 2, 0.30)';
export const CALENDAR_NEUTRAL_SOFT = 'rgba(154, 171, 204, 0.22)';

export const CALENDAR_LINE_COLOR: Record<CalendarCellLineKey, string> = {
  income: moneyFlow.income.solid,
  inflow: moneyFlow.income.solid,
  expense: moneyFlow.expense.solid,
  outflow: moneyFlow.expense.solid,
  investment: colors.accentOrange,
};

export type CalendarSummaryDetailLine = {
  label: string;
  text: string;
  amountText: string;
  count: number;
  color: string;
};

export type CalendarTypeKpiMatrixColumn = {
  key: CalendarSummaryKey;
  label: string;
  solid: string;
  soft: string;
};

export type CalendarTypeKpiMatrixCell = {
  text: string;
  amountText: string;
  count: number;
  color: string;
};

export type CalendarTypeKpiMatrixRow = {
  key: string;
  label: string;
  cells: CalendarTypeKpiMatrixCell[];
};

export type CalendarTypeKpiMatrix = {
  columns: CalendarTypeKpiMatrixColumn[];
  rows: CalendarTypeKpiMatrixRow[];
};

export type CalendarSummaryItem = {
  key: CalendarSummaryKey;
  label: string;
  solid: string;
  soft: string;
  text: string;
  /** Type-view matrix rows: Inflow / Outflow / Net + (count). */
  detailLines?: CalendarSummaryDetailLine[];
};

const TYPE_KPI_CHROME: Record<
  CalendarTypeKpiKey,
  { label: string; solid: string; soft: string }
> = {
  income: {
    label: 'Income',
    solid: CALENDAR_LINE_COLOR.income,
    soft: CALENDAR_INFLOW_SOFT,
  },
  expense: {
    label: 'Expense',
    solid: CALENDAR_LINE_COLOR.expense,
    soft: CALENDAR_OUTFLOW_SOFT,
  },
  investment: {
    label: 'Investment',
    solid: CALENDAR_LINE_COLOR.investment,
    soft: CALENDAR_INVEST_SOFT,
  },
};

function moneyLine(
  minor: number,
  count: number,
  currencySymbol: string,
  amountDisplayFormat: AmountDisplayFormat,
  color: string,
  label: string,
): CalendarSummaryDetailLine {
  const amountText = formatMoneyMinor(
    minor,
    currencySymbol,
    amountDisplayFormat,
  ).text;
  return {
    label,
    amountText,
    count,
    text: `${amountText} (${count})`,
    color,
  };
}

function typeKpiDetailLines(
  kpi: CalendarTypeKpi,
  currencySymbol: string,
  amountDisplayFormat: AmountDisplayFormat,
): CalendarSummaryDetailLine[] {
  const netColor =
    kpi.netMinor < 0
      ? CALENDAR_LINE_COLOR.outflow
      : CALENDAR_LINE_COLOR.inflow;
  return [
    moneyLine(
      kpi.inflowMinor,
      kpi.inflowCount,
      currencySymbol,
      amountDisplayFormat,
      CALENDAR_LINE_COLOR.inflow,
      'Inflow',
    ),
    moneyLine(
      kpi.outflowMinor,
      kpi.outflowCount,
      currencySymbol,
      amountDisplayFormat,
      CALENDAR_LINE_COLOR.outflow,
      'Outflow',
    ),
    moneyLine(
      kpi.netMinor,
      kpi.count,
      currencySymbol,
      amountDisplayFormat,
      netColor,
      'Net',
    ),
  ];
}

/**
 * Locked Type-view fold: Inflow / Outflow / Net × Income / Expense / Investment.
 * Null for cash-flow chips (no detail lines).
 */
export function calendarTypeKpiMatrixFromItems(
  items: readonly CalendarSummaryItem[],
): CalendarTypeKpiMatrix | null {
  if (items.length === 0) return null;
  const first = items[0]?.detailLines;
  if (!first || first.length === 0) return null;
  if (
    !items.every(
      (item) =>
        item.detailLines != null && item.detailLines.length === first.length,
    )
  ) {
    return null;
  }

  return {
    columns: items.map((item) => ({
      key: item.key,
      label: item.label,
      solid: item.solid,
      soft: item.soft,
    })),
    rows: first.map((line, rowIndex) => ({
      key: line.label.toLowerCase(),
      label: line.label,
      cells: items.map((item) => {
        const cell = item.detailLines![rowIndex]!;
        return {
          text: cell.text,
          amountText: cell.amountText,
          count: cell.count,
          color: cell.color,
        };
      }),
    })),
  };
}

export function buildCalendarSummaryItems(
  view: CalendarMetricView,
  totals: CalendarMonthTotals,
  currencySymbol: string,
  amountDisplayFormat: AmountDisplayFormat,
  typeKpis?: Record<CalendarTypeKpiKey, CalendarTypeKpi>,
): CalendarSummaryItem[] {
  const money = (minor: number) =>
    formatMoneyMinor(minor, currencySymbol, amountDisplayFormat).text;
  const items: CalendarSummaryItem[] = [];

  if (view === 'cashflow') {
    if (totals.inflowMinor > 0) {
      items.push({
        key: 'inflow',
        label: 'Inflow',
        solid: CALENDAR_LINE_COLOR.inflow,
        soft: CALENDAR_INFLOW_SOFT,
        text: money(totals.inflowMinor),
      });
    }
    if (totals.outflowMinor > 0) {
      items.push({
        key: 'outflow',
        label: 'Outflow',
        solid: CALENDAR_LINE_COLOR.outflow,
        soft: CALENDAR_OUTFLOW_SOFT,
        text: money(totals.outflowMinor),
      });
    }
    if (totals.netMinor !== 0) {
      const positive = totals.netMinor > 0;
      items.push({
        key: 'net',
        label: 'Net',
        solid: positive
          ? CALENDAR_LINE_COLOR.inflow
          : CALENDAR_LINE_COLOR.outflow,
        soft: positive ? CALENDAR_INFLOW_SOFT : CALENDAR_OUTFLOW_SOFT,
        text: money(totals.netMinor),
      });
    }
    return items;
  }

  if (typeKpis) {
    (['income', 'expense', 'investment'] as const).forEach((key) => {
      const kpi = typeKpis[key];
      if (kpi.count === 0) return;
      const chrome = TYPE_KPI_CHROME[key];
      const detailLines = typeKpiDetailLines(
        kpi,
        currencySymbol,
        amountDisplayFormat,
      );
      const netLine = detailLines[detailLines.length - 1];
      items.push({
        key,
        label: chrome.label,
        solid: chrome.solid,
        soft: chrome.soft,
        text: netLine?.text ?? '',
        detailLines,
      });
    });
    return items;
  }

  if (totals.incomeMinor !== 0) {
    items.push({
      key: 'income',
      label: 'Income',
      solid: CALENDAR_LINE_COLOR.income,
      soft: CALENDAR_INFLOW_SOFT,
      text: money(totals.incomeMinor),
    });
  }
  if (totals.expenseMinor !== 0) {
    items.push({
      key: 'expense',
      label: 'Expense',
      solid: CALENDAR_LINE_COLOR.expense,
      soft: CALENDAR_OUTFLOW_SOFT,
      text: money(totals.expenseMinor),
    });
  }
  if (totals.investmentMinor !== 0) {
    items.push({
      key: 'investment',
      label: 'Investment',
      solid: CALENDAR_LINE_COLOR.investment,
      soft: CALENDAR_INVEST_SOFT,
      text: money(totals.investmentMinor),
    });
  }
  return items;
}
