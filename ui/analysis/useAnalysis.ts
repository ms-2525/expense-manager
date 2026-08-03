import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';

import {
  buildAnalysisWindow,
  buildCategoryMatrix,
  buildCalendarDayCells,
  buildCompareRows,
  buildNameFieldRankings,
  buildTagRankings,
  buildTopCategoryRankings,
  buildTopChanges,
  buildTopSpends,
  buildTransferList,
  buildTrendSeries,
  ANALYSIS_PERIOD_OFFSET_MAX,
  clampAnalysisPeriodCount,
  clampAnalysisPeriodOffset,
  computeTransferTotals,
  DEFAULT_ANALYSIS_PERIOD_COUNT,
  formatAnalysisWindowRange,
  lineTouchesAccount,
  todayIsoLocal,
  type AnalysisGrain,
  type AnalysisWindow,
} from '@/domain/analysis';
import { DEFAULT_AMOUNT_DISPLAY_FORMAT, type AmountDisplayFormat } from '@/domain/money';
import { DEFAULT_FY_START_MONTH } from '@/domain/dates';
import { listAnalysisLines, listAccounts, openAppDatabase, type Account } from '@/storage/local';
import { getUserProfile } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';
import type { AnalysisLine, AnalysisTotals } from '@/domain/analysis/lines';

import {
  ANALYSIS_REPORTS,
  type AnalysisReportId,
} from './analysisReports';

export const GRAINS: AnalysisGrain[] = ['day', 'week', 'month', 'quarter', 'year'];

/** @deprecated Prefer ANALYSIS_REPORTS from analysisReports. */
export const REPORT_GALLERY = ANALYSIS_REPORTS;

export type { AnalysisReportId };
export type AnalysisScreen = 'overview' | 'report' | 'account-cats';

export type MatrixCategoryOption = {
  id: string;
  name: string;
  icon: string | null;
};

export type AnalysisState = {
  grain: AnalysisGrain;
  accountId: string | null;
  accountName: string;
  flow: 'expense' | 'income';
  typeFilter: 'ie' | 'income' | 'expense' | 'transfer';
  screen: AnalysisScreen;
  reportId: AnalysisReportId | null;
  focusAccountId: string | null;
  focusAccountName: string | null;
  /** Where account-cats was opened from (for back navigation). */
  accountCatsReturn: 'overview' | 'accounts';
  /** Last-N period columns in the analysis window (1–12). */
  periodCount: number;
  /**
   * Shift the last-N window into the past by this many grain steps
   * (0 = window ends at “now”).
   */
  periodOffset: number;
  /** Categories matrix filter; null = all categories. */
  matrixCategoryId: string | null;
  compareA: number;
  compareB: number;
  calYear: number;
  calMonth: number;
};

type AnalysisData = {
  accounts: Account[];
  lines: AnalysisLine[];
  window: AnalysisWindow;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  fyStartMonth: number;
  loading: boolean;
  error: string | null;
};

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/** Inclusive ISO span covering a calendar month (1–12). */
function calendarMonthSpan(year: number, month: number): { startIso: string; endIso: string } {
  const lastDay = new Date(year, month, 0).getDate();
  return {
    startIso: `${year}-${pad2(month)}-01`,
    endIso: `${year}-${pad2(month)}-${pad2(lastDay)}`,
  };
}

const defaults = (): AnalysisState => ({
  grain: 'month',
  accountId: null,
  accountName: 'All accounts',
  flow: 'expense',
  typeFilter: 'ie',
  screen: 'overview',
  reportId: null,
  focusAccountId: null,
  focusAccountName: null,
  accountCatsReturn: 'overview',
  periodCount: DEFAULT_ANALYSIS_PERIOD_COUNT,
  periodOffset: 0,
  matrixCategoryId: null,
  compareA: 0,
  compareB: 1,
  calYear: new Date().getFullYear(),
  calMonth: new Date().getMonth() + 1,
});

function clampCompareIndices(
  periodCount: number,
  compareA: number,
  compareB: number,
): { compareA: number; compareB: number } {
  const max = Math.max(0, periodCount - 1);
  let a = Math.min(Math.max(0, compareA), max);
  let b = Math.min(Math.max(0, compareB), max);
  if (periodCount > 1 && a === b) {
    b = a === 0 ? 1 : 0;
  }
  return { compareA: a, compareB: b };
}

/** Optional seed for stack drill screens (report / account matrix). */
export type UseAnalysisOptions = {
  mode?: AnalysisScreen;
  reportId?: AnalysisReportId | null;
  focusAccountId?: string | null;
  focusAccountName?: string | null;
  accountCatsReturn?: 'overview' | 'accounts';
  seed?: Partial<
    Pick<
      AnalysisState,
      | 'grain'
      | 'accountId'
      | 'accountName'
      | 'flow'
      | 'typeFilter'
      | 'periodCount'
      | 'periodOffset'
      | 'matrixCategoryId'
    >
  >;
};

function initialState(options?: UseAnalysisOptions): AnalysisState {
  const d = defaults();
  const seed = options?.seed ?? {};
  const periodCount = clampAnalysisPeriodCount(
    seed.periodCount ?? d.periodCount,
  );
  const periodOffset = clampAnalysisPeriodOffset(
    seed.periodOffset ?? d.periodOffset,
  );
  const { compareA, compareB } = clampCompareIndices(periodCount, 0, 1);
  return {
    ...d,
    ...seed,
    periodCount,
    periodOffset,
    compareA,
    compareB,
    screen: options?.mode ?? d.screen,
    reportId: options?.reportId ?? d.reportId,
    focusAccountId: options?.focusAccountId ?? d.focusAccountId,
    focusAccountName: options?.focusAccountName ?? d.focusAccountName,
    accountCatsReturn: options?.accountCatsReturn ?? d.accountCatsReturn,
  };
}

export function useAnalysis(options?: UseAnalysisOptions) {
  const { userId } = useDataMode();
  const [state, setState] = useState<AnalysisState>(() => initialState(options));
  const [data, setData] = useState<AnalysisData>({
    accounts: [],
    lines: [],
    window: buildAnalysisWindow('month'),
    currencySymbol: '₹',
    amountDisplayFormat: DEFAULT_AMOUNT_DISPLAY_FORMAT,
    fyStartMonth: DEFAULT_FY_START_MONTH,
    loading: true,
    error: null,
  });

  const load = useCallback(async () => {
    if (!userId) {
      setData((d) => ({ ...d, loading: false, error: 'Profile not ready.' }));
      return;
    }
    setData((d) => ({ ...d, loading: !d.accounts.length, error: d.accounts.length ? d.error : null }));
    try {
      const db = await openAppDatabase();
      const [accounts, profile] = await Promise.all([
        listAccounts(db, userId),
        getUserProfile(db, userId),
      ]);
      const fyMonth = profile?.fyStartMonth ?? DEFAULT_FY_START_MONTH;
      const window = buildAnalysisWindow(
        state.grain,
        fyMonth,
        state.periodCount,
        state.periodOffset,
      );

      // Load enough history for the grain window and the calendar month being viewed
      const calSpan = calendarMonthSpan(state.calYear, state.calMonth);
      const oldest = window.periods[window.periods.length - 1]!;
      const newest = window.periods[0]!;
      const windowStart = oldest.startIso;
      const windowEnd = newest.endIso;
      const allStart = windowStart < calSpan.startIso ? windowStart : calSpan.startIso;
      const allEnd = windowEnd > calSpan.endIso ? windowEnd : calSpan.endIso;

      const lines = await listAnalysisLines(db, userId, allStart, allEnd);

      setData({
        accounts,
        lines,
        window,
        currencySymbol: profile?.currencySymbol ?? '₹',
        amountDisplayFormat: profile?.amountDisplayFormat ?? DEFAULT_AMOUNT_DISPLAY_FORMAT,
        fyStartMonth: fyMonth,
        loading: false,
        error: null,
      });
    } catch (e) {
      setData((d) => ({
        ...d,
        loading: false,
        error: e instanceof Error ? e.message : 'Could not load analysis data.',
      }));
    }
  }, [
    userId,
    state.grain,
    state.periodCount,
    state.periodOffset,
    state.calYear,
    state.calMonth,
  ]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const setGrain = useCallback((grain: AnalysisGrain) => {
    // Changing grain resets the window to “ending now”.
    setState((s) => ({
      ...s,
      grain,
      periodOffset: 0,
      compareA: 0,
      compareB: Math.min(1, s.periodCount - 1),
    }));
  }, []);

  const setPeriodCount = useCallback((raw: number) => {
    const periodCount = clampAnalysisPeriodCount(raw);
    setState((s) => {
      const { compareA, compareB } = clampCompareIndices(
        periodCount,
        s.compareA,
        s.compareB,
      );
      return { ...s, periodCount, compareA, compareB };
    });
  }, []);

  /**
   * Slide the last-N window: +1 = one grain step further into the past,
   * −1 = toward the present (clamped at 0).
   */
  const stepPeriodOffset = useCallback((dir: 1 | -1) => {
    setState((s) => ({
      ...s,
      periodOffset: clampAnalysisPeriodOffset(s.periodOffset + dir),
    }));
  }, []);

  const resetPeriodOffset = useCallback(() => {
    setState((s) => ({ ...s, periodOffset: 0 }));
  }, []);

  const setMatrixCategoryId = useCallback((categoryId: string | null) => {
    setState((s) => ({ ...s, matrixCategoryId: categoryId }));
  }, []);

  const setAccount = useCallback((accountName: string, accounts: Account[]) => {
    if (accountName === 'All accounts') {
      setState((s) => ({ ...s, accountName: 'All accounts', accountId: null }));
      return;
    }
    const match = accounts.find((a) => a.name === accountName);
    setState((s) => ({
      ...s,
      accountName,
      accountId: match?.id ?? null,
    }));
  }, []);

  const setFlow = useCallback((flow: 'expense' | 'income') => {
    // Flow change invalidates a single-category filter (ids are per I/E set).
    setState((s) => ({ ...s, flow, matrixCategoryId: null }));
  }, []);

  const setTypeFilter = useCallback((tf: AnalysisState['typeFilter']) => {
    setState((s) => ({ ...s, typeFilter: tf }));
  }, []);

  const setCompare = useCallback((a: number, b: number) => {
    setState((s) => ({ ...s, compareA: a, compareB: b }));
  }, []);

  const stepCalMonth = useCallback((dir: 1 | -1) => {
    setState((s) => {
      const d = new Date(s.calYear, s.calMonth - 1 + dir, 1);
      return { ...s, calYear: d.getFullYear(), calMonth: d.getMonth() + 1 };
    });
  }, []);

  /** Lines scoped by the global account chrome filter. */
  const scopedLines = useMemo(() => {
    if (!state.accountId) return data.lines;
    return data.lines.filter((l) => lineTouchesAccount(l, state.accountId!));
  }, [data.lines, state.accountId]);

  /**
   * Lines for the category matrix: when drilling into an account card,
   * scope to that focus account regardless of the global chrome filter.
   */
  const matrixLines = useMemo(() => {
    if (state.screen === 'account-cats' && state.focusAccountId) {
      return data.lines.filter((l) => lineTouchesAccount(l, state.focusAccountId!));
    }
    return scopedLines;
  }, [data.lines, scopedLines, state.screen, state.focusAccountId]);

  const overviewTotals = useMemo((): AnalysisTotals => {
    const latestPeriod = data.window.periods[0];
    if (!latestPeriod) return computeTransferTotals([], state.accountId);
    const periodLines = scopedLines.filter(
      (l) => l.transactionDate >= latestPeriod.startIso && l.transactionDate <= latestPeriod.endIso,
    );
    return computeTransferTotals(periodLines, state.accountId);
  }, [scopedLines, data.window, state.accountId]);

  const accountTotals = useMemo(() => {
    const latestPeriod = data.window.periods[0];
    if (!latestPeriod) {
      return data.accounts.map((a) => ({
        account: a,
        totals: computeTransferTotals([], a.id),
      }));
    }
    return data.accounts.map((a) => {
      const lines = data.lines.filter(
        (l) =>
          lineTouchesAccount(l, a.id) &&
          l.transactionDate >= latestPeriod.startIso &&
          l.transactionDate <= latestPeriod.endIso,
      );
      return { account: a, totals: computeTransferTotals(lines, a.id) };
    });
  }, [data.accounts, data.lines, data.window]);

  /** Category ranking flow from Overview type chips. Transfer → empty (no categories). */
  const rankingFlow = useMemo((): 'expense' | 'income' | null => {
    if (state.typeFilter === 'transfer') return null;
    if (state.typeFilter === 'income') return 'income';
    return 'expense'; // ie + expense
  }, [state.typeFilter]);

  const topCategories = useMemo(() => {
    if (!rankingFlow || !data.window.periods[0]) return [];
    return buildTopCategoryRankings(scopedLines, data.window.periods[0], rankingFlow);
  }, [scopedLines, data.window, rankingFlow]);

  const topChanges = useMemo(() => {
    if (!rankingFlow) return [];
    return buildTopChanges(scopedLines, data.window, rankingFlow);
  }, [scopedLines, data.window, rankingFlow]);

  /**
   * Shared category filter options (I/E only) for Categories matrix + calendar.
   * Sorted A→Z; includes any category present in the scoped account lines.
   */
  const categoryFilterOptions = useMemo((): MatrixCategoryOption[] => {
    const map = new Map<string, MatrixCategoryOption>();
    for (const l of scopedLines) {
      if (l.type === 'transfer') continue;
      const id = l.categoryId ?? '__others__';
      if (!map.has(id)) {
        map.set(id, {
          id,
          name: l.categoryName ?? 'Others',
          icon: l.categoryIcon,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
    );
  }, [scopedLines]);

  /** @deprecated Prefer categoryFilterOptions — same list for matrix + calendar. */
  const matrixCategoryOptions = categoryFilterOptions;

  /** Full matrix before category filter. */
  const matrixAll = useMemo(() => {
    return buildCategoryMatrix(matrixLines, data.window, state.flow);
  }, [matrixLines, data.window, state.flow]);

  const matrix = useMemo(() => {
    if (!state.matrixCategoryId) return matrixAll;
    return matrixAll.filter((r) => r.categoryId === state.matrixCategoryId);
  }, [matrixAll, state.matrixCategoryId]);

  const trendSeries = useMemo(() => {
    return buildTrendSeries(scopedLines, data.window, state.accountId);
  }, [scopedLines, data.window, state.accountId]);

  const compareRows = useMemo(() => {
    return buildCompareRows(scopedLines, data.window, state.compareA, state.compareB, state.accountId);
  }, [scopedLines, data.window, state.compareA, state.compareB, state.accountId]);

  /** Lines for calendar day cells — optional single-category scope. */
  const calendarLines = useMemo(() => {
    if (!state.matrixCategoryId) return scopedLines;
    return scopedLines.filter(
      (l) =>
        l.type !== 'transfer' &&
        (l.categoryId ?? '__others__') === state.matrixCategoryId,
    );
  }, [scopedLines, state.matrixCategoryId]);

  const calCells = useMemo(() => {
    const todayIso = todayIsoLocal();
    return buildCalendarDayCells(
      calendarLines,
      state.calYear,
      state.calMonth,
      todayIso,
    );
  }, [calendarLines, state.calYear, state.calMonth]);

  const topSpends = useMemo(() => {
    if (!data.window.periods[0]) return [];
    return buildTopSpends(scopedLines, data.window.periods[0], 10);
  }, [scopedLines, data.window]);

  const transferList = useMemo(() => {
    return buildTransferList(scopedLines, data.window);
  }, [scopedLines, data.window]);

  const rankedByField = useMemo(() => {
    const flow = state.flow;
    return {
      tags: buildTagRankings(scopedLines, flow),
      payees: buildNameFieldRankings(scopedLines, 'payeeName', flow),
      modes: buildNameFieldRankings(scopedLines, 'paymentModeName', flow),
    };
  }, [scopedLines, state.flow]);

  const windowRangeLabel = useMemo(
    () => formatAnalysisWindowRange(data.window),
    [data.window],
  );

  const canStepPeriodForward = state.periodOffset > 0;
  const canStepPeriodBack = state.periodOffset < ANALYSIS_PERIOD_OFFSET_MAX;

  return {
    state,
    data,
    setGrain,
    setPeriodCount,
    stepPeriodOffset,
    resetPeriodOffset,
    setMatrixCategoryId,
    setAccount,
    setFlow,
    setTypeFilter,
    setCompare,
    stepCalMonth,
    scopedLines,
    overviewTotals,
    accountTotals,
    topCategories,
    topChanges,
    matrix,
    matrixCategoryOptions,
    categoryFilterOptions,
    calendarLines,
    trendSeries,
    compareRows,
    calCells,
    rankedByField,
    topSpends,
    transferList,
    rankingFlow,
    windowRangeLabel,
    canStepPeriodForward,
    canStepPeriodBack,
    reload: load,
  };
}
