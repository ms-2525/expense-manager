/**
 * One Analysis transaction-sheet controller (hub + reports + calendar).
 * Remembers the tap and rebuilds matching rows from latest lines on reload.
 * Pass the full sorted list — `AnalysisTransactionSheet` pages (do not slice).
 */

import { useRouter, type Href } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';

import {
  analysisWindowInclusiveSpan,
  type AnalysisBreakdownDimension,
  type CalendarSummaryKey,
  type HubCategoryRow,
  type HubSubCategoryRow,
  CASHBACK_RATES_NO_RATE_LABEL,
} from '@/domain/analysis';
import { cashbackWellLabel } from '@/features/rewardConversion';
import { pad2 } from '@/domain/dates';
import type { AnalysisMatrixCellPress } from '@/ui/analysis/analysisMatrixCell';
import type { CashbackRatesCellPress } from '@/ui/analysis/cashbackRatesCell';
import type { AnalysisReportId } from '@/ui/analysis/analysisReports';
import {
  analysisCalendarSummarySheetSubtitle,
  analysisHubSheetSubtitle,
  analysisMatrixSheetSubtitle,
  analysisSheetPaintFromQuery,
  CALENDAR_SUMMARY_SHEET_TITLES,
  type AnalysisTransactionSheetQuery,
} from '@/ui/analysis/analysisTransactionSheetQuery';
import type { useAnalysis } from '@/ui/analysis/useAnalysis';

type AnalysisApi = ReturnType<typeof useAnalysis>;

export type UseAnalysisTransactionSheetOptions = {
  variant?: 'report' | 'account-cats' | 'hub';
  reportId?: AnalysisReportId | null;
};

export function useAnalysisTransactionSheet(
  analysis: AnalysisApi,
  options?: UseAnalysisTransactionSheetOptions,
) {
  const router = useRouter();
  const { state, data, scopedLines, calendarLines } = analysis;
  const variant = options?.variant ?? 'hub';
  const reportId = options?.reportId ?? null;

  const [visible, setVisible] = useState(false);
  const [query, setQuery] = useState<AnalysisTransactionSheetQuery | null>(
    null,
  );

  const lineCtx = useMemo(
    () => ({
      scopedLines,
      allLines: data.lines,
      calendarLines,
      focusAccountId: state.focusAccountId,
      accountId: state.accountId,
    }),
    [
      scopedLines,
      data.lines,
      calendarLines,
      state.focusAccountId,
      state.accountId,
    ],
  );

  const paint = useMemo(
    () => analysisSheetPaintFromQuery(query, lineCtx),
    [query, lineCtx],
  );

  const openQuery = useCallback((next: AnalysisTransactionSheetQuery) => {
    setQuery(next);
    setVisible(true);
  }, []);

  const closeSheet = useCallback(() => {
    setVisible(false);
  }, []);

  const reopenSheet = useCallback(() => {
    setVisible(true);
  }, []);

  const openPeriodSheet = useCallback(
    (
      title: string,
      categoryId: string,
      subcategoryId: string | null | undefined,
    ) => {
      const period = data.window.periods[0];
      if (!period) return;
      openQuery({
        kind: 'category-period',
        title,
        subtitle: analysisHubSheetSubtitle(
          state.flow,
          period.label,
          state.accountName,
        ),
        categoryId,
        subcategoryId: subcategoryId ?? null,
        startIso: period.startIso,
        endIso: period.endIso,
        flow: state.flow,
        lineSource: 'scoped',
      });
    },
    [data.window.periods, openQuery, state.accountName, state.flow],
  );

  const openCategory = useCallback(
    (category: HubCategoryRow) => {
      openPeriodSheet(category.categoryName, category.categoryId, null);
    },
    [openPeriodSheet],
  );

  const openSubcategory = useCallback(
    (category: HubCategoryRow, sub: HubSubCategoryRow) => {
      openPeriodSheet(
        `${category.categoryName} · ${sub.subcategoryName}`,
        category.categoryId,
        sub.subcategoryId,
      );
    },
    [openPeriodSheet],
  );

  const openCell = useCallback(
    (cell: AnalysisMatrixCellPress) => {
      const periodData = data.window.periods.find(
        (p) => p.label === cell.periodLabel,
      );
      if (!periodData) return;
      const lineSource =
        variant === 'account-cats' && state.focusAccountId
          ? 'focus-account'
          : 'scoped';
      const scopeName =
        variant === 'account-cats' && state.focusAccountName
          ? state.focusAccountName
          : state.accountName;
      const title = cell.subcategoryName
        ? `${cell.categoryName} · ${cell.subcategoryName}`
        : cell.categoryName;
      openQuery({
        kind: 'category-period',
        title,
        subtitle: analysisMatrixSheetSubtitle(
          state.flow,
          cell.periodLabel,
          scopeName,
        ),
        categoryId: cell.categoryId,
        subcategoryId: cell.subcategoryId,
        startIso: periodData.startIso,
        endIso: periodData.endIso,
        flow: state.flow,
        lineSource,
        ...(reportId === 'investments'
          ? { investmentView: state.investmentMatrixView }
          : {}),
      });
    },
    [
      data.window.periods,
      openQuery,
      reportId,
      state.accountName,
      state.flow,
      state.focusAccountId,
      state.focusAccountName,
      state.investmentMatrixView,
      variant,
    ],
  );

  const openCalendarDay = useCallback(
    (day: number) => {
      const iso = `${String(state.calYear).padStart(4, '0')}-${pad2(state.calMonth)}-${pad2(day)}`;
      openQuery({
        kind: 'calendar-day',
        title: iso,
        subtitle: '',
        titleDateIso: iso,
        iso,
      });
    },
    [openQuery, state.calMonth, state.calYear],
  );

  const openCalendarSummary = useCallback(
    (key: CalendarSummaryKey) => {
      openQuery({
        kind: 'calendar-summary',
        title: CALENDAR_SUMMARY_SHEET_TITLES[key],
        subtitle: analysisCalendarSummarySheetSubtitle(
          state.calYear,
          state.calMonth,
          state.accountName,
        ),
        key,
        year: state.calYear,
        month: state.calMonth,
      });
    },
    [openQuery, state.accountName, state.calMonth, state.calYear],
  );

  const openCashbackRate = useCallback(
    (cell: CashbackRatesCellPress) => {
      const periods = data.window.periods;
      if (periods.length === 0) return;
      const startIso = periods[periods.length - 1]!.startIso;
      const endIso = periods[0]!.endIso;
      const rowTitle =
        cell.dimension === 'payee'
          ? cell.paymentModeName
            ? `${cell.payeeName} · ${cell.paymentModeName}`
            : (cell.payeeName ?? 'Payee')
          : cell.subcategoryName
            ? `${cell.categoryName} · ${cell.subcategoryName}`
            : (cell.categoryName ?? 'Category');
      const pctBit = cell.noRateOnly
        ? ` · ${CASHBACK_RATES_NO_RATE_LABEL}`
        : cell.percentBp == null
          ? ''
          : ` · ${cashbackWellLabel(cell.percentBp, cell.rewardPointValuePaise)}`;
      openQuery({
        kind: 'cashback-rate',
        title: rowTitle,
        subtitle: `${cell.accountName}${pctBit} · ${analysis.windowRangeLabel}`,
        accountIds: cell.accountIds,
        percentBp: cell.noRateOnly ? null : cell.percentBp,
        rewardPointValuePaise: cell.rewardPointValuePaise,
        noRateOnly: cell.noRateOnly,
        categoryId: cell.categoryId,
        subcategoryId: cell.subcategoryId,
        payeeId: cell.payeeId,
        paymentModeId: cell.paymentModeId,
        startIso,
        endIso,
      });
    },
    [analysis.windowRangeLabel, data.window.periods, openQuery],
  );

  /** Breakdown ranked row (payee / mode / tag / “No …”) → its transactions. */
  const openBreakdownField = useCallback(
    (dimension: AnalysisBreakdownDimension, name: string) => {
      const span = analysisWindowInclusiveSpan(data.window);
      const period = data.window.periods[0];
      if (!span || !period) return;
      openQuery({
        kind: 'breakdown-field',
        title: name,
        subtitle: analysisHubSheetSubtitle(
          state.flow,
          period.label,
          state.accountName,
        ),
        dimension,
        name,
        flow: state.flow,
        startIso: span.startIso,
        endIso: span.endIso,
      });
    },
    [data.window, openQuery, state.accountName, state.flow],
  );

  const openTransaction = useCallback(
    (transactionId: string) => {
      router.push(`/transactions/${transactionId}` as Href);
    },
    [router],
  );

  return {
    sheet: {
      visible,
      title: paint.title,
      subtitle: paint.subtitle,
      titleDateIso: paint.titleDateIso,
      transactions: paint.transactions,
    },
    openCategory,
    openSubcategory,
    openCell,
    openCalendarDay,
    openCalendarSummary,
    openCashbackRate,
    openBreakdownField,
    closeSheet,
    reopenSheet,
    openTransaction,
    currencySymbol: data.currencySymbol,
    amountDisplayFormat: data.amountDisplayFormat,
    dateDisplayFormat: data.dateDisplayFormat,
  };
}
