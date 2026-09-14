/**
 * Analysis transaction-sheet tap + rebuild.
 * Store the tap (category / day / chip), not a frozen row list. Rebuild from
 * latest analysis lines after Edit/Back so amount/date/category/delete stick.
 */

import {
  analysisDateOnly,
  analysisLineCashflowMinor,
  filterAnalysisLinesForBreakdown,
  filterAnalysisLinesForCategoryPeriod,
  filterAnalysisLinesForCashbackRate,
  filterCalendarLinesForSummary,
  lineTouchesAccount,
  sortAnalysisLinesByAmountDesc,
  type AnalysisBreakdownDimension,
  type AnalysisFlow,
  type AnalysisLine,
  type CalendarSummaryKey,
  type InvestmentMatrixView,
} from '@/domain/analysis';
import { formatYearMonthLabel, pad2 } from '@/domain/dates';
import { analysisFlowLabel } from '@/ui/analysis/analysisFlowLabels';

export type AnalysisSheetLineSource = 'scoped' | 'focus-account';

type SheetChrome = {
  title: string;
  subtitle: string;
  titleDateIso?: string | null;
};

export type CategoryPeriodSheetQuery = SheetChrome & {
  kind: 'category-period';
  categoryId: string;
  subcategoryId: string | null;
  startIso: string;
  endIso: string;
  flow: AnalysisFlow;
  lineSource: AnalysisSheetLineSource;
  investmentView?: InvestmentMatrixView;
};

export type CalendarDaySheetQuery = SheetChrome & {
  kind: 'calendar-day';
  iso: string;
};

export type CalendarSummarySheetQuery = SheetChrome & {
  kind: 'calendar-summary';
  key: CalendarSummaryKey;
  year: number;
  month: number;
};

export type CashbackRateSheetQuery = SheetChrome & {
  kind: 'cashback-rate';
  accountIds: readonly string[];
  percentBp: number | null;
  /** Exact pair tap — with `percentBp`, match this point value too. */
  rewardPointValuePaise?: number;
  noRateOnly?: boolean;
  categoryId: string | null;
  subcategoryId: string | null;
  payeeId: string | null;
  paymentModeId: string | null;
  startIso: string;
  endIso: string;
};

export type BreakdownFieldSheetQuery = SheetChrome & {
  kind: 'breakdown-field';
  dimension: AnalysisBreakdownDimension;
  /** Ranked row label, including “No payee” / “No payment mode” / “No tags”. */
  name: string;
  flow: AnalysisFlow;
  startIso: string;
  endIso: string;
};

export type AnalysisTransactionSheetQuery =
  | CategoryPeriodSheetQuery
  | CalendarDaySheetQuery
  | CalendarSummarySheetQuery
  | CashbackRateSheetQuery
  | BreakdownFieldSheetQuery;

export type AnalysisTransactionSheetLineCtx = {
  scopedLines: readonly AnalysisLine[];
  allLines: readonly AnalysisLine[];
  calendarLines: readonly AnalysisLine[];
  focusAccountId: string | null;
  accountId: string | null;
};

export type AnalysisTransactionSheetPaint = {
  title: string;
  subtitle: string;
  titleDateIso: string | null;
  transactions: AnalysisLine[];
};

export const EMPTY_ANALYSIS_SHEET_PAINT: AnalysisTransactionSheetPaint = {
  title: '',
  subtitle: '',
  titleDateIso: null,
  transactions: [],
};

export const CALENDAR_SUMMARY_SHEET_TITLES: Record<CalendarSummaryKey, string> =
  {
    income: 'Income',
    expense: 'Expense',
    investment: 'Investment',
    inflow: 'Inflow',
    outflow: 'Outflow',
    net: 'Net',
  };

export function analysisHubSheetSubtitle(
  flow: AnalysisFlow,
  periodLabel: string,
  accountName: string | null | undefined,
): string {
  const scopeName = accountName || 'All accounts';
  return `${analysisFlowLabel(flow)} · ${periodLabel} · ${scopeName} · by amount`;
}

export function analysisMatrixSheetSubtitle(
  flow: AnalysisFlow,
  periodLabel: string,
  scopeName: string,
): string {
  return `${analysisFlowLabel(flow)} · ${periodLabel} · ${scopeName}`;
}

export function analysisCalendarSummarySheetSubtitle(
  year: number,
  month: number,
  accountName: string,
): string {
  const monthLabel = formatYearMonthLabel(`${year}-${pad2(month)}`);
  return `${monthLabel} · ${accountName}`;
}

function categoryPeriodSource(
  query: CategoryPeriodSheetQuery,
  ctx: AnalysisTransactionSheetLineCtx,
): readonly AnalysisLine[] {
  if (query.lineSource === 'focus-account' && ctx.focusAccountId) {
    return ctx.allLines.filter((l) =>
      lineTouchesAccount(l, ctx.focusAccountId!),
    );
  }
  return ctx.scopedLines;
}

function filterCalendarDayLines(
  lines: readonly AnalysisLine[],
  iso: string,
  accountId: string | null,
): AnalysisLine[] {
  return lines.filter((l) => {
    if (analysisDateOnly(l.transactionDate) !== iso) return false;
    return analysisLineCashflowMinor(l, accountId) !== 0;
  });
}

/** Matching rows for this tap, largest |amount| first. Missing / moved rows drop off. */
export function analysisLinesForSheetQuery(
  query: AnalysisTransactionSheetQuery | null,
  ctx: AnalysisTransactionSheetLineCtx,
): AnalysisLine[] {
  if (!query) return [];
  if (query.kind === 'category-period') {
    const matching = filterAnalysisLinesForCategoryPeriod(
      categoryPeriodSource(query, ctx),
      {
        flow: query.flow,
        categoryId: query.categoryId,
        subcategoryId: query.subcategoryId,
        startIso: query.startIso,
        endIso: query.endIso,
        ...(query.investmentView != null
          ? { investmentView: query.investmentView }
          : {}),
      },
    );
    return sortAnalysisLinesByAmountDesc(matching);
  }
  if (query.kind === 'calendar-day') {
    return sortAnalysisLinesByAmountDesc(
      filterCalendarDayLines(ctx.calendarLines, query.iso, ctx.accountId),
    );
  }
  if (query.kind === 'cashback-rate') {
    return sortAnalysisLinesByAmountDesc(
      filterAnalysisLinesForCashbackRate(ctx.scopedLines, {
        accountIds: query.accountIds,
        percentBp: query.percentBp,
        rewardPointValuePaise: query.rewardPointValuePaise,
        noRateOnly: query.noRateOnly,
        categoryId: query.categoryId,
        subcategoryId: query.subcategoryId,
        payeeId: query.payeeId,
        paymentModeId: query.paymentModeId,
        startIso: query.startIso,
        endIso: query.endIso,
      }),
    );
  }
  if (query.kind === 'breakdown-field') {
    return sortAnalysisLinesByAmountDesc(
      filterAnalysisLinesForBreakdown(ctx.scopedLines, {
        dimension: query.dimension,
        name: query.name,
        flow: query.flow,
        startIso: query.startIso,
        endIso: query.endIso,
      }),
    );
  }
  return sortAnalysisLinesByAmountDesc(
    filterCalendarLinesForSummary(ctx.calendarLines, {
      year: query.year,
      month: query.month,
      accountId: ctx.accountId,
      key: query.key,
    }),
  );
}

export function analysisSheetPaintFromQuery(
  query: AnalysisTransactionSheetQuery | null,
  ctx: AnalysisTransactionSheetLineCtx,
): AnalysisTransactionSheetPaint {
  if (!query) return EMPTY_ANALYSIS_SHEET_PAINT;
  return {
    title: query.title,
    subtitle: query.subtitle,
    titleDateIso:
      query.titleDateIso ?? (query.kind === 'calendar-day' ? query.iso : null),
    transactions: analysisLinesForSheetQuery(query, ctx),
  };
}
