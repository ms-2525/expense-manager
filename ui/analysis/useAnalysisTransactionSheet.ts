/**
 * Analysis drill controller.
 * - Normal taps push the full-page `/analysis/transactions` route with the
 *   tapped query rebuilt from latest lines on that page.
 * - Wide cash-flow calendar (landscape Modal) keeps the same list hosted in
 *   its 75% pane — local query state, no navigation while landscape is open.
 */

import { useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';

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
import { scopeFromAnalysisState } from '@/ui/analysis/analysisRoutes';
import type { AnalysisDrillContext } from '@/ui/analysis/analysisDrillRoute';
import { analysisDrillHref } from '@/ui/analysis/analysisDrillRoute';
import {
  analysisCalendarSummarySheetSubtitle,
  analysisHubSheetSubtitle,
  analysisMatrixSheetSubtitle,
  analysisSheetPaintFromQuery,
  CALENDAR_SUMMARY_SHEET_TITLES,
  type AnalysisTransactionSheetLineCtx,
  type AnalysisTransactionSheetQuery,
} from '@/ui/analysis/analysisTransactionSheetQuery';
import type { AnalysisSheetTxnRestore } from '@/ui/analysis/analysisSheetTxnRestore';
import type { useAnalysis } from '@/ui/analysis/useAnalysis';

type AnalysisApi = ReturnType<typeof useAnalysis>;

export type UseAnalysisTransactionSheetOptions = {
  variant?: 'report' | 'account-cats' | 'hub';
  reportId?: AnalysisReportId | null;
  /** Card statement locked report — mirrors useAnalysis chrome data. */
  lockScope?: boolean;
};

/** Shared line context for the route query rebuild. */
export function analysisSheetLineCtxFromAnalysis(
  analysis: AnalysisApi,
): AnalysisTransactionSheetLineCtx {
  return {
    scopedLines: analysis.scopedLines,
    allLines: analysis.data.lines,
    calendarLines: analysis.calendarLines,
    focusAccountId: analysis.state.focusAccountId,
    accountId: analysis.state.accountId,
  };
}

export function useAnalysisTransactionSheet(
  analysis: AnalysisApi,
  options?: UseAnalysisTransactionSheetOptions,
) {
  const router = useRouter();
  const { state, data, scopedLines, calendarLines } = analysis;
  const variant = options?.variant ?? 'hub';
  const reportId = options?.reportId ?? null;
  const lockScope = options?.lockScope === true;

  /** Wide landscape calendar hosted pane only (never a portrait modal). */
  const [visible, setVisible] = useState(false);
  const [query, setQuery] = useState<AnalysisTransactionSheetQuery | null>(
    null,
  );
  /** Kept here because the landscape Modal unmounts while detail is open. */
  const hostedListSnapshotRef = useRef<AnalysisSheetTxnRestore | null>(null);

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

  const drillCtx = useMemo(
    (): AnalysisDrillContext => ({
      mode:
        variant === 'account-cats'
          ? 'account-cats'
          : variant === 'report'
            ? 'report'
            : 'overview',
      reportId,
      focusAccountId: state.focusAccountId,
      focusAccountName: state.focusAccountName,
      lockScope,
      scope: scopeFromAnalysisState(state),
      calYear: state.calYear,
      calMonth: state.calMonth,
    }),
    [variant, reportId, lockScope, state],
  );

  const pushQuery = useCallback(
    (next: AnalysisTransactionSheetQuery) => {
      router.push(analysisDrillHref(next, drillCtx));
    },
    [drillCtx, router],
  );

  const openHostedQuery = useCallback((next: AnalysisTransactionSheetQuery) => {
    hostedListSnapshotRef.current = null;
    setQuery(next);
    setVisible(true);
  }, []);

  const onHostedListSnapshotChange = useCallback(
    (snapshot: AnalysisSheetTxnRestore) => {
      hostedListSnapshotRef.current = snapshot;
    },
    [],
  );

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
      pushQuery({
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
    [data.window.periods, pushQuery, state.accountName, state.flow],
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
      pushQuery({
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
      pushQuery,
      reportId,
      state.accountName,
      state.flow,
      state.focusAccountId,
      state.focusAccountName,
      state.investmentMatrixView,
      variant,
    ],
  );

  const calendarDayQuery = useCallback(
    (day: number): AnalysisTransactionSheetQuery => {
      const iso = `${String(state.calYear).padStart(4, '0')}-${pad2(state.calMonth)}-${pad2(day)}`;
      return {
        kind: 'calendar-day',
        title: iso,
        subtitle: '',
        titleDateIso: iso,
        iso,
      };
    },
    [state.calMonth, state.calYear],
  );

  const calendarSummaryQuery = useCallback(
    (key: CalendarSummaryKey): AnalysisTransactionSheetQuery => ({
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
    }),
    [state.accountName, state.calMonth, state.calYear],
  );

  const openCalendarDay = useCallback(
    (day: number) => {
      pushQuery(calendarDayQuery(day));
    },
    [calendarDayQuery, pushQuery],
  );

  const openCalendarSummary = useCallback(
    (key: CalendarSummaryKey) => {
      pushQuery(calendarSummaryQuery(key));
    },
    [calendarSummaryQuery, pushQuery],
  );

  /** Wide landscape calendar: open the same list inside the 75% pane. */
  const openCalendarDayHosted = useCallback(
    (day: number) => {
      openHostedQuery(calendarDayQuery(day));
    },
    [calendarDayQuery, openHostedQuery],
  );

  const openCalendarSummaryHosted = useCallback(
    (key: CalendarSummaryKey) => {
      openHostedQuery(calendarSummaryQuery(key));
    },
    [calendarSummaryQuery, openHostedQuery],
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
      pushQuery({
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
    [analysis.windowRangeLabel, data.window.periods, pushQuery],
  );

  /** Breakdown ranked row (payee / mode / tag / “No …”) → its transactions. */
  const openBreakdownField = useCallback(
    (dimension: AnalysisBreakdownDimension, name: string) => {
      const span = analysisWindowInclusiveSpan(data.window);
      const period = data.window.periods[0];
      if (!span || !period) return;
      pushQuery({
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
    [data.window, pushQuery, state.accountName, state.flow],
  );

  const openTransaction = useCallback(
    (transactionId: string) => {
      router.push(`/transactions/${transactionId}`);
    },
    [router],
  );

  return {
    /** Hosted landscape pane paint only. */
    sheet: {
      visible,
      title: paint.title,
      subtitle: paint.subtitle,
      titleDateIso: paint.titleDateIso,
      transactions: paint.transactions,
      hostedRestore: hostedListSnapshotRef.current,
      onSnapshotChange: onHostedListSnapshotChange,
    },
    openCategory,
    openSubcategory,
    openCell,
    openCalendarDay,
    openCalendarDayHosted,
    openCalendarSummary,
    openCalendarSummaryHosted,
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
