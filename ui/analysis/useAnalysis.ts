import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';

import {
  buildAnalysisWindow,
  buildCategoryMatrix,
  buildCalendarDayCells,
  buildCompareRows,
  buildTopCategoryRankings,
  buildTopChanges,
  buildTrendSeries,
  computeTransferTotals,
  todayIsoLocal,
  type AnalysisGrain,
  type AnalysisWindow,
  type CalendarDayCell,
  type CategoryMatrixRow,
  type CategoryRankEntry,
  type CompareRow,
  type TrendSeriesPoint,
} from '@/domain/analysis';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  DEFAULT_FY_START_MONTH,
  type AmountDisplayFormat,
} from '@/domain/money';
import { listAnalysisLines, listAccounts, openAppDatabase, type Account } from '@/storage/local';
import { getUserProfile } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';
import type { AnalysisLine, AnalysisTotals } from '@/domain/analysis/lines';

export const GRAINS: AnalysisGrain[] = ['day', 'week', 'month', 'quarter', 'year'];

export const REPORT_GALLERY: { id: AnalysisReportId; icon: string; title: string; desc: string }[] = [
  { id: 'categories', icon: '▦', title: 'Categories', desc: 'Cat × subcat matrix · last 4' },
  { id: 'trends', icon: '📈', title: 'Trends', desc: 'Income, expense & transfer' },
  { id: 'accounts', icon: '🏦', title: 'Accounts', desc: 'All accounts · tap for categories' },
  { id: 'tags', icon: '🏷', title: 'Tags', desc: 'Tag totals across periods' },
  { id: 'payees', icon: '👤', title: 'Payees', desc: 'Who you paid / received from' },
  { id: 'modes', icon: '💳', title: 'Payment modes', desc: 'UPI, card, cash…' },
  { id: 'top', icon: '★', title: 'Top spends', desc: 'Largest transactions in period' },
  { id: 'cashflow', icon: '📅', title: 'Cash-flow calendar', desc: 'Monthly · E / I / T per day' },
  { id: 'transfers', icon: '⇄', title: 'Transfers', desc: 'Isolated from I/E totals' },
  { id: 'compare', icon: '⇄⇄', title: 'Compare periods', desc: 'Pick two periods · side-by-side + net' },
];

export type AnalysisReportId =
  | 'categories' | 'trends' | 'accounts' | 'tags' | 'payees' | 'modes'
  | 'top' | 'cashflow' | 'transfers' | 'compare';

export type AnalysisScreen = 'overview' | 'report' | 'account-cats';

export type AnalysisState = {
  grain: AnalysisGrain;
  accountId: string | null;
  accountName: string;
  flow: 'expense' | 'income';
  typeFilter: 'ie' | 'income' | 'expense' | 'transfer';
  screen: AnalysisScreen;
  reportId: AnalysisReportId | null;
  focusAccountName: string | null;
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

const defaults = (): AnalysisState => ({
  grain: 'month',
  accountId: null,
  accountName: 'All accounts',
  flow: 'expense',
  typeFilter: 'ie',
  screen: 'overview',
  reportId: null,
  focusAccountName: null,
  compareA: 0,
  compareB: 1,
  calYear: new Date().getFullYear(),
  calMonth: new Date().getMonth() + 1,
});

export function useAnalysis() {
  const { userId } = useDataMode();
  const [state, setState] = useState<AnalysisState>(defaults());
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
      const window = buildAnalysisWindow(state.grain, fyMonth);

      // Span from earliest to latest period
      const allStart = window.periods[3].startIso;
      const allEnd = window.periods[0].endIso;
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
  }, [userId, state.grain]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const setGrain = useCallback((grain: AnalysisGrain) => {
    setState((s) => ({ ...s, grain }));
  }, []);

  const setAccount = useCallback((accountName: string) => {
    setState((s) => ({
      ...s,
      accountName,
      accountId: accountName === 'All accounts' ? null : accountName,
    }));
  }, []);

  const setFlow = useCallback((flow: 'expense' | 'income') => {
    setState((s) => ({ ...s, flow }));
  }, []);

  const setTypeFilter = useCallback((tf: AnalysisState['typeFilter']) => {
    setState((s) => ({ ...s, typeFilter: tf }));
  }, []);

  const openReport = useCallback((reportId: AnalysisReportId) => {
    setState((s) => ({ ...s, screen: 'report', reportId }));
  }, []);

  const openAccountCats = useCallback((accountName: string) => {
    setState((s) => ({ ...s, screen: 'account-cats', focusAccountName: accountName }));
  }, []);

  const goBack = useCallback(() => {
    setState((s) => ({ ...s, screen: 'overview', reportId: null, focusAccountName: null }));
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

  // Derived: filter lines for selected account
  const scopedLines = useMemo(() => {
    if (!state.accountId) return data.lines;
    // For scoped view, we need lines that touch this account
    const account = data.accounts.find((a) => a.name === state.accountId);
    if (!account) return data.lines;
    return data.lines.filter((l) => l.accountId === account.id);
  }, [data.lines, state.accountId, data.accounts]);

  // Overview totals for the newest period
  const overviewTotals = useMemo((): AnalysisTotals => {
    const latestPeriod = data.window.periods[0];
    const periodLines = scopedLines.filter(
      (l) => l.transactionDate >= latestPeriod.startIso && l.transactionDate <= latestPeriod.endIso,
    );
    return computeTransferTotals(periodLines, state.accountId);
  }, [scopedLines, data.window, state.accountId]);

  // Account totals for each account card
  const accountTotals = useMemo(() => {
    const latestPeriod = data.window.periods[0];
    return data.accounts.map((a) => {
      const lines = data.lines.filter(
        (l) =>
          l.accountId === a.id &&
          l.transactionDate >= latestPeriod.startIso &&
          l.transactionDate <= latestPeriod.endIso,
      );
      return {
        account: a,
        totals: computeTransferTotals(lines, a.id),
      };
    });
  }, [data.accounts, data.lines, data.window]);

  // Rankings
  const topCategories = useMemo(() => {
    const flow = state.typeFilter === 'income' ? 'income' : 'expense';
    return buildTopCategoryRankings(scopedLines, data.window.periods[0], flow);
  }, [scopedLines, data.window, state.typeFilter]);

  const topChanges = useMemo(() => {
    const flow = state.typeFilter === 'income' ? 'income' : 'expense';
    return buildTopChanges(scopedLines, data.window, flow);
  }, [scopedLines, data.window, state.typeFilter]);

  // Matrix
  const matrix = useMemo(() => {
    return buildCategoryMatrix(scopedLines, data.window, state.flow);
  }, [scopedLines, data.window, state.flow]);

  // Trends
  const trendSeries = useMemo(() => {
    return buildTrendSeries(scopedLines, data.window, state.accountId);
  }, [scopedLines, data.window, state.accountId]);

  // Compare
  const compareRows = useMemo(() => {
    return buildCompareRows(scopedLines, data.window, state.compareA, state.compareB, state.accountId);
  }, [scopedLines, data.window, state.compareA, state.compareB, state.accountId]);

  // Calendar
  const calCells = useMemo(() => {
    const todayIso = todayIsoLocal();
    return buildCalendarDayCells(scopedLines, state.calYear, state.calMonth, todayIso);
  }, [scopedLines, state.calYear, state.calMonth]);

  // Ranked reports: tags, payees, modes
  const rankedByField = useMemo(() => {
    const f = (field: 'tagNames' | 'payeeName' | 'paymentModeName') => {
      const map = new Map<string, number>();
      for (const l of scopedLines) {
        if (l.type === 'transfer') continue;
        const key = l[field];
        if (!key) continue;
        // For tags, iterate the array
        if (field === 'tagNames') {
          const tags = l.tagNames;
          for (const t of tags) {
            map.set(t, (map.get(t) ?? 0) + l.amountMinor);
          }
        } else {
          map.set(key, (map.get(key) ?? 0) + l.amountMinor);
        }
      }
      return Array.from(map.entries())
        .map(([name, amt]) => ({ name, amt }))
        .sort((a, b) => b.amt - a.amt);
    };
    return {
      tags: f('tagNames'),
      payees: f('payeeName'),
      modes: f('paymentModeName'),
    };
  }, [scopedLines]);

  // Top spends
  const topSpends = useMemo(() => {
    const latestPeriod = data.window.periods[0];
    return scopedLines
      .filter(
        (l) =>
          l.type === 'expense' &&
          l.transactionDate >= latestPeriod.startIso &&
          l.transactionDate <= latestPeriod.endIso,
      )
      .sort((a, b) => b.amountMinor - a.amountMinor)
      .slice(0, 10);
  }, [scopedLines, data.window]);

  return {
    state,
    data,
    setGrain,
    setAccount,
    setFlow,
    setTypeFilter,
    openReport,
    openAccountCats,
    goBack,
    setCompare,
    stepCalMonth,
    scopedLines,
    overviewTotals,
    accountTotals,
    topCategories,
    topChanges,
    matrix,
    trendSeries,
    compareRows,
    calCells,
    rankedByField,
    topSpends,
    reload: load,
  };
}
