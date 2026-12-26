import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';

import {
  ANALYSIS_GRAINS,
  buildAnalysisWindow,
  buildCustomAnalysisWindow,
  buildCategoryMatrix,
  buildCalendarDayCells,
  buildCompareRows,
  buildNameFieldRankings,
  buildTagRankings,
  analysisDateOnly,
  analysisLineMatchesFlow,
  buildCashbackReport,
  cashbackReportSourceLines,
  buildCashbackRatesReport,
  buildTopTransactions,
  buildTransferList,
  buildTrendSeries,
  buildInvestmentCategoryMatrix,
  computeInvestmentInflowOutflowTotals,
  hubCategoryRowsFromMatrix,
  linesInAnalysisWindow,
  filterAnalysisLinesHiddenArchived,
  ANALYSIS_PERIOD_OFFSET_MAX,
  clampAnalysisPeriodCount,
  clampAnalysisPeriodOffset,
  computeTransferTotals,
  DEFAULT_ANALYSIS_PERIOD_COUNT,
  formatAnalysisWindowRange,
  analysisWindowNewestPeriodSpan,
  lineTouchesAccount,
  todayIsoLocal,
  type AnalysisFlow,
  type AnalysisGrain,
  type AnalysisPeriod,
  type AnalysisWindow,
  type HubCategoryRow,
  type InvestmentMatrixView,
} from '@/domain/analysis';
import { partitionAccountsByArchived, type OrderedAccountType } from '@/domain/accounts';
import { DEFAULT_AMOUNT_DISPLAY_FORMAT, type AmountDisplayFormat } from '@/domain/money';
import { REWARD_CONVERSION_ENABLED } from '@/features/rewardConversion';
import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  DEFAULT_FY_START_MONTH,
  pad2,
  statementCycleWindowForDate,
  type DateDisplayFormat,
} from '@/domain/dates';
import type { MasterScope } from '@/domain/masters';
import {
  getMasterScopeMap,
  listAccountTypes,
  listAnalysisLines,
  listAccountsIncludingArchived,
  openAppDatabase,
  type Account,
} from '@/storage/local';
import { getUserProfile } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { useSoftRefreshLoading } from '@/ui/hooks/useSoftRefreshLoading';
import type { AnalysisLine } from '@/domain/analysis/lines';

import {
  analysisPeriodAfterAccountFilter,
  isCreditCardStatementCyclePeriod,
  shiftedStatementCyclePeriod,
  statementCycleStepAvailability,
} from './analysisAccountPeriod';
import {
  analysisWindowPeriodCount,
  type AnalysisReportId,
} from './analysisReports';

/** UI re-export of domain grain list (stable import path for screens). */
export const GRAINS: readonly AnalysisGrain[] = ANALYSIS_GRAINS;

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
  flow: AnalysisFlow;
  screen: AnalysisScreen;
  reportId: AnalysisReportId | null;
  focusAccountId: string | null;
  focusAccountName: string | null;
  /** Last-N period columns in the analysis window (1–12). Ignored in custom mode. */
  periodCount: number;
  /**
   * Shift the last-N window into the past by this many grain steps
   * (0 = window ends at “now”). Always 0 in custom mode.
   */
  periodOffset: number;
  /**
   * Inclusive custom range (Home rules, max 360 days). When both set, the
   * analysis window is that single period instead of last-N grain buckets.
   */
  customStartIso: string | null;
  customEndIso: string | null;
  /** Categories matrix filter; null = all categories. */
  matrixCategoryId: string | null;
  compareA: number;
  compareB: number;
  calYear: number;
  calMonth: number;
  /** Investments report matrix pill — outflows | inflows | net. */
  investmentMatrixView: InvestmentMatrixView;
};

type AnalysisData = {
  accounts: Account[];
  accountTypes: OrderedAccountType[];
  groupAccountsByType: boolean;
  lines: AnalysisLine[];
  window: AnalysisWindow;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  /** Profile date format — same SSOT as detail linked-card labels. */
  dateDisplayFormat: DateDisplayFormat;
  fyStartMonth: number;
  categoryMasterScope: MasterScope;
  payeeMasterScope: MasterScope;
  loading: boolean;
  /**
   * True while a reload is in flight after the first successful paint.
   * Hub keeps last paint (`listRefreshPaint`). Cashback amount / rates swap
   * the heavy list for a spinner (`analysisHeavyBodyBusy`).
   */
  refreshing: boolean;
  error: string | null;
};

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
  screen: 'overview',
  reportId: null,
  focusAccountId: null,
  focusAccountName: null,
  periodCount: DEFAULT_ANALYSIS_PERIOD_COUNT,
  periodOffset: 0,
  customStartIso: null,
  customEndIso: null,
  matrixCategoryId: null,
  compareA: 0,
  compareB: 1,
  calYear: new Date().getFullYear(),
  calMonth: new Date().getMonth() + 1,
  investmentMatrixView: 'outflows',
});

function isCustomPeriodState(
  s: Pick<AnalysisState, 'customStartIso' | 'customEndIso'>,
): s is { customStartIso: string; customEndIso: string } {
  return s.customStartIso != null && s.customEndIso != null;
}

function resolveAnalysisWindow(
  state: Pick<
    AnalysisState,
    | 'grain'
    | 'periodCount'
    | 'periodOffset'
    | 'customStartIso'
    | 'customEndIso'
    | 'reportId'
    | 'screen'
  >,
  fyStartMonth: number,
): AnalysisWindow {
  if (isCustomPeriodState(state)) {
    return buildCustomAnalysisWindow(
      state.customStartIso,
      state.customEndIso,
      state.grain,
    );
  }
  const surface =
    state.screen === 'overview'
      ? 'hub'
      : state.screen === 'account-cats'
        ? 'account-cats'
        : 'report';
  return buildAnalysisWindow(
    state.grain,
    fyStartMonth,
    analysisWindowPeriodCount(surface, state.reportId, state.periodCount),
    state.periodOffset,
  );
}

/** Point cash-flow calendar at the month covering a period’s end date. */
function calMonthFromPeriod(
  period: AnalysisPeriod | undefined,
): { calYear: number; calMonth: number } | null {
  if (!period) return null;
  const end = analysisDateOnly(period.endIso);
  const y = Number(end.slice(0, 4));
  const m = Number(end.slice(5, 7));
  if (!Number.isFinite(y) || !Number.isFinite(m) || m < 1 || m > 12) {
    return null;
  }
  return { calYear: y, calMonth: m };
}

function applyAccountPeriodFields(
  s: AnalysisState,
  period: {
    grain: AnalysisGrain;
    customStartIso: string | null;
    customEndIso: string | null;
    periodOffset: number;
    periodCount: number;
  },
  fyStartMonth: number,
): AnalysisState {
  if (period.customStartIso != null && period.customEndIso != null) {
    const window = buildCustomAnalysisWindow(
      period.customStartIso,
      period.customEndIso,
      period.grain,
    );
    const range = window.customRange!;
    const cal = calMonthFromPeriod(window.periods[0]);
    return {
      ...s,
      grain: period.grain,
      customStartIso: range.startIso,
      customEndIso: range.endIso,
      periodOffset: 0,
      periodCount: 1,
      compareA: 0,
      compareB: 0,
      ...(cal ?? {}),
    };
  }

  const next: AnalysisState = {
    ...s,
    grain: period.grain,
    customStartIso: null,
    customEndIso: null,
    periodOffset: period.periodOffset,
    periodCount: period.periodCount,
  };
  const { compareA, compareB } = clampCompareIndices(
    next.periodCount,
    s.compareA,
    s.compareB,
  );
  const window = resolveAnalysisWindow(next, fyStartMonth);
  const cal = calMonthFromPeriod(window.periods[0]);
  return cal
    ? { ...next, compareA, compareB, ...cal }
    : { ...next, compareA, compareB };
}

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

/** Session-only Hide archived (all Analysis routes; not SQLite). Default off = include. */
let sessionHideArchivedAccounts = false;

export function __resetAnalysisHideArchivedForTests(): void {
  sessionHideArchivedAccounts = false;
}

/** Optional seed for stack drill screens (report / account matrix). */
export type UseAnalysisOptions = {
  mode?: AnalysisScreen;
  reportId?: AnalysisReportId | null;
  focusAccountId?: string | null;
  focusAccountName?: string | null;
  /** Card statement doorway — locks scope chips on stack report. */
  lockScope?: boolean;
  /**
   * When false, skip SQLite (wait for native stack enter — same gate as
   * Search / Add). Default true.
   */
  loadEnabled?: boolean;
  seed?: Partial<
    Pick<
      AnalysisState,
      | 'grain'
      | 'accountId'
      | 'accountName'
      | 'flow'
      | 'periodCount'
      | 'periodOffset'
      | 'customStartIso'
      | 'customEndIso'
      | 'matrixCategoryId'
      | 'calYear'
      | 'calMonth'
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
  const merged: AnalysisState = {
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
  };
  // Align cash-flow month with the scoped window (not “today” alone), so
  // opening a report with a stepped/custom period does not show a blank month.
  const window = resolveAnalysisWindow(merged, DEFAULT_FY_START_MONTH);
  const cal = calMonthFromPeriod(window.periods[0]);
  if (cal) {
    merged.calYear = cal.calYear;
    merged.calMonth = cal.calMonth;
  }
  // Drill routes can open a stepped cash-flow month (not the window month).
  if (
    seed.calYear != null &&
    seed.calMonth != null &&
    Number.isInteger(seed.calYear) &&
    Number.isInteger(seed.calMonth) &&
    seed.calMonth >= 1 &&
    seed.calMonth <= 12
  ) {
    merged.calYear = seed.calYear;
    merged.calMonth = seed.calMonth;
  }
  if (options?.reportId === 'investments') {
    merged.flow = 'investment';
    merged.investmentMatrixView = 'outflows';
  }
  return merged;
}

export function useAnalysis(options?: UseAnalysisOptions) {
  const { userId } = useDataMode();
  const loadEnabled = options?.loadEnabled !== false;
  const { loading, setLoading, beginSoftLoad, markSoftPainted } =
    useSoftRefreshLoading();
  const [state, setState] = useState<AnalysisState>(() => initialState(options));
  const fyStartMonthRef = useRef(DEFAULT_FY_START_MONTH);
  const monthOffsetBeforeCardRef = useRef<number | null>(null);
  const [hideArchivedAccounts, setHideArchivedAccountsState] = useState(
    () => sessionHideArchivedAccounts,
  );
  const [data, setData] = useState<AnalysisData>({
    accounts: [],
    accountTypes: [],
    groupAccountsByType: false,
    lines: [],
    window: buildAnalysisWindow('month'),
    currencySymbol: '₹',
    amountDisplayFormat: DEFAULT_AMOUNT_DISPLAY_FORMAT,
    dateDisplayFormat: DEFAULT_DATE_DISPLAY_FORMAT,
    fyStartMonth: DEFAULT_FY_START_MONTH,
    categoryMasterScope: 'global',
    payeeMasterScope: 'global',
    loading: true,
    refreshing: false,
    error: null,
  });

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      setData((d) => ({ ...d, loading: false, error: 'Profile not ready.' }));
      return;
    }
    beginSoftLoad('analysis');
    setData((d) =>
      d.accounts.length > 0 ? { ...d, refreshing: true, error: null } : d,
    );
    try {
      const db = await openAppDatabase();
      const [accounts, accountTypes, profile, scopes] = await Promise.all([
        listAccountsIncludingArchived(db, userId),
        listAccountTypes(db, userId),
        getUserProfile(db, userId),
        getMasterScopeMap(db, userId),
      ]);
      const fyMonth = profile?.fyStartMonth ?? DEFAULT_FY_START_MONTH;
      const window = resolveAnalysisWindow(state, fyMonth);
      const fyChanged = fyStartMonthRef.current !== fyMonth;
      fyStartMonthRef.current = fyMonth;
      let calYear = state.calYear;
      let calMonth = state.calMonth;
      if (fyChanged) {
        const cal = calMonthFromPeriod(window.periods[0]);
        if (cal) {
          calYear = cal.calYear;
          calMonth = cal.calMonth;
          setState((s) => ({ ...s, ...cal }));
        }
      }

      // Load enough history for the grain/custom window and the calendar month.
      const calSpan = calendarMonthSpan(calYear, calMonth);
      const oldest = window.periods[window.periods.length - 1]!;
      const newest = window.periods[0]!;
      const windowStart = oldest.startIso;
      const windowEnd = newest.endIso;
      const allStart = windowStart < calSpan.startIso ? windowStart : calSpan.startIso;
      const allEnd = windowEnd > calSpan.endIso ? windowEnd : calSpan.endIso;

      const lines = await listAnalysisLines(db, userId, allStart, allEnd);

      setData({
        accounts,
        accountTypes: accountTypes.map((t) => ({ name: t.name })),
        groupAccountsByType: profile?.groupAccountsByType ?? false,
        lines,
        window,
        currencySymbol: profile?.currencySymbol ?? '₹',
        amountDisplayFormat: profile?.amountDisplayFormat ?? DEFAULT_AMOUNT_DISPLAY_FORMAT,
        dateDisplayFormat: profile?.dateDisplayFormat ?? DEFAULT_DATE_DISPLAY_FORMAT,
        fyStartMonth: fyMonth,
        categoryMasterScope: scopes.category,
        payeeMasterScope: scopes.payee,
        loading: false,
        refreshing: false,
        error: null,
      });
      markSoftPainted('analysis');
    } catch (e) {
      setData((d) => ({
        ...d,
        loading: false,
        refreshing: false,
        error: e instanceof Error ? e.message : 'Could not load analysis data.',
      }));
    } finally {
      setLoading(false);
    }
  }, [
    userId,
    state.grain,
    state.periodCount,
    state.periodOffset,
    state.customStartIso,
    state.customEndIso,
    state.calYear,
    state.calMonth,
    beginSoftLoad,
    markSoftPainted,
    setLoading,
  ]);

  useFocusEffect(
    useCallback(() => {
      setHideArchivedAccountsState(sessionHideArchivedAccounts);
      if (!loadEnabled) return;
      void load();
    }, [load, loadEnabled]),
  );

  const setGrain = useCallback(
    (grain: AnalysisGrain) => {
      // Grain mode clears custom range and resets the window to “ending now”.
      monthOffsetBeforeCardRef.current = null;
      setState((s) => {
        const next = {
          ...s,
          grain,
          periodOffset: 0,
          customStartIso: null as string | null,
          customEndIso: null as string | null,
          compareA: 0,
          compareB: Math.min(1, s.periodCount - 1),
        };
        const window = resolveAnalysisWindow(next, data.fyStartMonth);
        const cal = calMonthFromPeriod(window.periods[0]);
        return cal ? { ...next, ...cal } : next;
      });
    },
    [data.fyStartMonth],
  );

  /** Inclusive custom range — single period window (Home max 360 days). */
  const setCustomRange = useCallback((startIso: string, endIso: string) => {
    setState((s) => {
      const window = buildCustomAnalysisWindow(startIso, endIso, s.grain);
      const range = window.customRange!;
      const cal = calMonthFromPeriod(window.periods[0]);
      return {
        ...s,
        customStartIso: range.startIso,
        customEndIso: range.endIso,
        periodOffset: 0,
        periodCount: 1,
        compareA: 0,
        compareB: 0,
        ...(cal ?? {}),
      };
    });
  }, []);

  const setPeriodCount = useCallback((raw: number) => {
    const periodCount = clampAnalysisPeriodCount(raw);
    setState((s) => {
      // Period-count only applies to grain mode.
      if (isCustomPeriodState(s)) return s;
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
   * Credit-card statement-cycle custom: previous / next cycle instead.
   * Also moves cash-flow calendar to the newest period’s month.
   */
  const stepPeriodOffset = useCallback(
    (dir: 1 | -1) => {
      setState((s) => {
        const cycleArgs = {
          account:
            data.accounts.find((a) => a.id === s.accountId) ?? null,
          customStartIso: s.customStartIso,
          customEndIso: s.customEndIso,
        };
        if (isCreditCardStatementCyclePeriod(cycleArgs)) {
          const shifted = shiftedStatementCyclePeriod(
            cycleArgs.customStartIso,
            cycleArgs.customEndIso,
            cycleArgs.account.billingCycleDay,
            dir,
            todayIsoLocal(),
          );
          if (!shifted) return s;
          return applyAccountPeriodFields(
            s,
            {
              grain: s.grain,
              customStartIso: shifted.startIso,
              customEndIso: shifted.endIso,
              periodOffset: 0,
              periodCount: 1,
            },
            data.fyStartMonth,
          );
        }
        if (isCustomPeriodState(s)) return s;
        const periodOffset = clampAnalysisPeriodOffset(s.periodOffset + dir);
        const next = { ...s, periodOffset };
        const window = resolveAnalysisWindow(next, data.fyStartMonth);
        const cal = calMonthFromPeriod(window.periods[0]);
        return cal ? { ...next, ...cal } : next;
      });
    },
    [data.fyStartMonth, data.accounts],
  );

  const resetPeriodOffset = useCallback(() => {
    setState((s) => {
      const cycleArgs = {
        account: data.accounts.find((a) => a.id === s.accountId) ?? null,
        customStartIso: s.customStartIso,
        customEndIso: s.customEndIso,
      };
      if (isCreditCardStatementCyclePeriod(cycleArgs)) {
        const open = statementCycleWindowForDate(
          todayIsoLocal(),
          cycleArgs.account.billingCycleDay,
        );
        return applyAccountPeriodFields(
          s,
          {
            grain: s.grain,
            customStartIso: open.startIso,
            customEndIso: open.endIso,
            periodOffset: 0,
            periodCount: 1,
          },
          data.fyStartMonth,
        );
      }
      const next = { ...s, periodOffset: 0 };
      const window = resolveAnalysisWindow(next, data.fyStartMonth);
      const cal = calMonthFromPeriod(window.periods[0]);
      return cal ? { ...next, ...cal } : next;
    });
  }, [data.fyStartMonth, data.accounts]);

  const setMatrixCategoryId = useCallback((categoryId: string | null) => {
    setState((s) => ({ ...s, matrixCategoryId: categoryId }));
  }, []);

  const setAccount = useCallback((accountName: string, accounts: Account[]) => {
    const match =
      accountName === 'All accounts'
        ? null
        : (accounts.find((a) => a.name === accountName) ?? null);
    const nextId = match?.id ?? null;
    setState((s) => {
      if (s.accountId === nextId) {
        return {
          ...s,
          accountName: match ? accountName : 'All accounts',
          accountId: nextId,
        };
      }
      const currentWindow = resolveAnalysisWindow(s, data.fyStartMonth);
      const anchorIso =
        analysisWindowNewestPeriodSpan(currentWindow)?.startIso ??
        todayIsoLocal();
      const { period, savedMonthPeriodOffset } =
        analysisPeriodAfterAccountFilter({
          account: match,
          anchorIso,
          grain: s.grain,
          periodOffset: s.periodOffset,
          periodCount: s.periodCount,
          isCustom: isCustomPeriodState(s),
          savedMonthPeriodOffset: monthOffsetBeforeCardRef.current,
        });
      monthOffsetBeforeCardRef.current = savedMonthPeriodOffset;
      return applyAccountPeriodFields(
        {
          ...s,
          accountName: match ? accountName : 'All accounts',
          accountId: nextId,
        },
        period,
        data.fyStartMonth,
      );
    });
  }, [data.fyStartMonth]);

  const setFlow = useCallback((flow: AnalysisFlow) => {
    // Flow change invalidates a single-category filter (ids are per I/E set;
    // transfers have no category).
    setState((s) => ({ ...s, flow, matrixCategoryId: null }));
  }, []);

  const setInvestmentMatrixView = useCallback((view: InvestmentMatrixView) => {
    setState((s) => ({ ...s, investmentMatrixView: view }));
  }, []);

  const setHideArchivedAccounts = useCallback(
    (hide: boolean) => {
      sessionHideArchivedAccounts = hide;
      setHideArchivedAccountsState(hide);
      if (!hide) return;
      setState((s) => {
        if (!s.accountId) return s;
        const selected = data.accounts.find((a) => a.id === s.accountId);
        if (selected?.isArchived) {
          const currentWindow = resolveAnalysisWindow(s, data.fyStartMonth);
          const anchorIso =
            analysisWindowNewestPeriodSpan(currentWindow)?.startIso ??
            todayIsoLocal();
          const { period, savedMonthPeriodOffset } =
            analysisPeriodAfterAccountFilter({
              account: null,
              anchorIso,
              grain: s.grain,
              periodOffset: s.periodOffset,
              periodCount: s.periodCount,
              isCustom: isCustomPeriodState(s),
              savedMonthPeriodOffset: monthOffsetBeforeCardRef.current,
            });
          monthOffsetBeforeCardRef.current = savedMonthPeriodOffset;
          return applyAccountPeriodFields(
            { ...s, accountId: null, accountName: 'All accounts' },
            period,
            data.fyStartMonth,
          );
        }
        return s;
      });
    },
    [data.accounts, data.fyStartMonth],
  );

  const setCompare = useCallback((a: number, b: number) => {
    setState((s) => ({ ...s, compareA: a, compareB: b }));
  }, []);

  const stepCalMonth = useCallback((dir: 1 | -1) => {
    setState((s) => {
      const d = new Date(s.calYear, s.calMonth - 1 + dir, 1);
      return { ...s, calYear: d.getFullYear(), calMonth: d.getMonth() + 1 };
    });
  }, []);

  const visibleAccounts = useMemo(() => {
    if (!hideArchivedAccounts) return data.accounts;
    return partitionAccountsByArchived(data.accounts).active;
  }, [data.accounts, hideArchivedAccounts]);

  const visibleLines = useMemo(
    () => filterAnalysisLinesHiddenArchived(data.lines, hideArchivedAccounts),
    [data.lines, hideArchivedAccounts],
  );

  /** Lines scoped by the global account chrome filter. */
  const scopedLines = useMemo(() => {
    if (!state.accountId) return visibleLines;
    return visibleLines.filter((l) => lineTouchesAccount(l, state.accountId!));
  }, [visibleLines, state.accountId]);

  /**
   * Account-scoped lines limited to the active analysis window span.
   * Rankings must not include the extra calendar-month padding load.
   */
  const windowScopedLines = useMemo(
    () => linesInAnalysisWindow(scopedLines, data.window),
    [scopedLines, data.window],
  );

  /**
   * Lines for the category matrix: when drilling into an account card,
   * scope to that focus account regardless of the global chrome filter.
   */
  const matrixLines = useMemo(() => {
    if (state.screen === 'account-cats' && state.focusAccountId) {
      return visibleLines.filter((l) =>
        lineTouchesAccount(l, state.focusAccountId!),
      );
    }
    return scopedLines;
  }, [visibleLines, scopedLines, state.screen, state.focusAccountId]);

  /** Per-account I/E/T for the Accounts report (newest period). */
  const accountTotals = useMemo(() => {
    const latestPeriod = data.window.periods[0];
    if (!latestPeriod) {
      return visibleAccounts.map((a) => ({
        account: a,
        totals: computeTransferTotals([], a.id),
      }));
    }
    return visibleAccounts.map((a) => {
      const lines = visibleLines.filter(
        (l) =>
          lineTouchesAccount(l, a.id) &&
          analysisDateOnly(l.transactionDate) >=
            analysisDateOnly(latestPeriod.startIso) &&
          analysisDateOnly(l.transactionDate) <=
            analysisDateOnly(latestPeriod.endIso),
      );
      return { account: a, totals: computeTransferTotals(lines, a.id) };
    });
  }, [visibleAccounts, visibleLines, data.window]);

  /**
   * Category filter options for Categories matrix + cash-flow calendar.
   * - Matrix / account-cats: scoped to current presentation flow (expense vs investment).
   * - Cash-flow calendar: all non-transfer cats (grid is full E/I/Inv cash flow).
   * Sorted A→Z.
   */
  const categoryFilterOptions = useMemo((): MatrixCategoryOption[] => {
    const cashflowAllCats = state.reportId === 'cashflow';
    const effectiveFlow =
      state.reportId === 'investments' ? 'investment' : state.flow;
    const map = new Map<string, MatrixCategoryOption>();
    for (const l of scopedLines) {
      if (l.type === 'transfer') continue;
      if (
        !cashflowAllCats &&
        effectiveFlow !== 'transfer' &&
        !analysisLineMatchesFlow(l, effectiveFlow)
      ) {
        continue;
      }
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
  }, [scopedLines, state.flow, state.reportId]);

  /** Full matrix before category filter. */
  const matrixAll = useMemo(() => {
    return buildCategoryMatrix(matrixLines, data.window, state.flow);
  }, [matrixLines, data.window, state.flow]);

  const matrix = useMemo(() => {
    if (!state.matrixCategoryId) return matrixAll;
    return matrixAll.filter((r) => r.categoryId === state.matrixCategoryId);
  }, [matrixAll, state.matrixCategoryId]);

  const investmentMatrixAll = useMemo(() => {
    return buildInvestmentCategoryMatrix(
      matrixLines,
      data.window,
      state.investmentMatrixView,
    );
  }, [matrixLines, data.window, state.investmentMatrixView]);

  const investmentMatrix = useMemo(() => {
    if (!state.matrixCategoryId) return investmentMatrixAll;
    return investmentMatrixAll.filter(
      (r) => r.categoryId === state.matrixCategoryId,
    );
  }, [investmentMatrixAll, state.matrixCategoryId]);

  const investmentInflowOutflowTotals = useMemo(() => {
    return computeInvestmentInflowOutflowTotals(matrixLines, data.window);
  }, [matrixLines, data.window]);

  /**
   * Hub top-categories tree — newest period only, largest → smallest,
   * with expandable subcats (shared by overview + “View all” screen).
   */
  const hubCategories = useMemo((): HubCategoryRow[] => {
    return hubCategoryRowsFromMatrix(matrixAll);
  }, [matrixAll]);

  const trendSeries = useMemo(() => {
    return buildTrendSeries(scopedLines, data.window, state.accountId);
  }, [scopedLines, data.window, state.accountId]);

  const compareRows = useMemo(() => {
    return buildCompareRows(scopedLines, data.window, state.compareA, state.compareB, state.accountId);
  }, [scopedLines, data.window, state.compareA, state.compareB, state.accountId]);

  /**
   * Lines for cash-flow calendar day cells.
   *
   * Always includes Expense + Income + Transfer for the month grid (product:
   * cash-flow shows E/I/T per day). Type chip does **not** hide other types
   * here — it still drives Categories / Top transactions / hub.
   *
   * Optional category chip: keep I/E in that category; drop transfers (no cat).
   */
  const calendarLines = useMemo(() => {
    if (!state.matrixCategoryId) return scopedLines;
    const catId = state.matrixCategoryId;
    return scopedLines.filter(
      (l) =>
        l.type !== 'transfer' && (l.categoryId ?? '__others__') === catId,
    );
  }, [scopedLines, state.matrixCategoryId]);

  const calCells = useMemo(() => {
    const todayIso = todayIsoLocal();
    return buildCalendarDayCells(
      calendarLines,
      state.calYear,
      state.calMonth,
      todayIso,
      // Account scope signs transfers; portfolio zeros them (same as list cash flow).
      state.accountId,
    );
  }, [calendarLines, state.calYear, state.calMonth, state.accountId]);

  const topSpends = useMemo(() => {
    if (!data.window.periods[0]) return [];
    return buildTopTransactions(
      scopedLines,
      data.window.periods[0],
      state.flow,
      10,
    );
  }, [scopedLines, data.window, state.flow]);

  const transferList = useMemo(() => {
    return buildTransferList(scopedLines, data.window);
  }, [scopedLines, data.window]);

  const cashbackReport = useMemo(() => {
    return buildCashbackReport(
      cashbackReportSourceLines(scopedLines, state.flow),
      data.window,
      { rewardConversionSort: REWARD_CONVERSION_ENABLED },
    );
  }, [scopedLines, data.window, state.flow]);

  const cashbackRatesReport = useMemo(() => {
    const fromStatement =
      options?.lockScope === true && options?.reportId === 'cashback-rates';
    return buildCashbackRatesReport(
      scopedLines,
      data.window,
      visibleAccounts.map((a) => ({
        id: a.id,
        name: a.name,
        icon: a.icon,
      })),
      {
        rewardConversionSort: REWARD_CONVERSION_ENABLED,
        ...(fromStatement
          ? {
              includeNoRateByCategory: true,
              pinnedAccountId: state.accountId,
            }
          : {}),
      },
    );
  }, [
    scopedLines,
    data.window,
    visibleAccounts,
    options?.lockScope,
    options?.reportId,
    state.accountId,
  ]);

  const rankedByField = useMemo(() => {
    const flow = state.flow;
    const withEmpty = { includeEmpty: true } as const;
    // Window-scoped — not the full load span (which also covers calendar month).
    return {
      tags: buildTagRankings(windowScopedLines, flow, withEmpty),
      payees: buildNameFieldRankings(
        windowScopedLines,
        'payeeName',
        flow,
        withEmpty,
      ),
      modes: buildNameFieldRankings(
        windowScopedLines,
        'paymentModeName',
        flow,
        withEmpty,
      ),
    };
  }, [windowScopedLines, state.flow]);

  const windowRangeLabel = useMemo(
    () => formatAnalysisWindowRange(data.window),
    [data.window],
  );

  const isCustomPeriod = isCustomPeriodState(state);
  const cycleArgs = {
    account: data.accounts.find((a) => a.id === state.accountId) ?? null,
    customStartIso: state.customStartIso,
    customEndIso: state.customEndIso,
  };
  const cycleStep = isCreditCardStatementCyclePeriod(cycleArgs)
    ? statementCycleStepAvailability({
        startIso: cycleArgs.customStartIso,
        endIso: cycleArgs.customEndIso,
        billingCycleDay: cycleArgs.account.billingCycleDay,
        asOfIso: todayIsoLocal(),
      })
    : null;
  const canStepPeriodForward = cycleStep
    ? cycleStep.canNewer
    : !isCustomPeriod && state.periodOffset > 0;
  const canStepPeriodBack = cycleStep
    ? cycleStep.canOlder
    : !isCustomPeriod && state.periodOffset < ANALYSIS_PERIOD_OFFSET_MAX;

  return {
    state,
    data: { ...data, accounts: visibleAccounts, lines: visibleLines, loading },
    hideArchivedAccounts,
    setHideArchivedAccounts,
    setGrain,
    setCustomRange,
    setPeriodCount,
    stepPeriodOffset,
    resetPeriodOffset,
    setMatrixCategoryId,
    setAccount,
    setFlow,
    setInvestmentMatrixView,
    setCompare,
    stepCalMonth,
    scopedLines,
    accountTotals,
    hubCategories,
    matrix,
    investmentMatrix,
    investmentInflowOutflowTotals,
    categoryFilterOptions,
    calendarLines,
    trendSeries,
    compareRows,
    calCells,
    rankedByField,
    topSpends,
    transferList,
    cashbackReport,
    cashbackRatesReport,
    windowRangeLabel,
    isCustomPeriod,
    canStepPeriodForward,
    canStepPeriodBack,
    reload: load,
  };
}
