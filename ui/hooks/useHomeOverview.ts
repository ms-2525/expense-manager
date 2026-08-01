import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';

import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  DEFAULT_FY_START_MONTH,
  defaultHomePeriodState,
  formatHomePeriodLabel,
  homePeriodStateForMode,
  resolveHomePeriodWindow,
  stepHomePeriod,
  type DateDisplayFormat,
  type HomePeriodMode,
  type HomePeriodState,
} from '@/domain/dates';
import {
  aggregatePeriodStatsByAccount,
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  emptyLedgerPeriodTotals,
  type AmountDisplayFormat,
  type LedgerPeriodTotals,
} from '@/domain/money';
import {
  listAccountCurrentBalances,
  listAccountPeriodStatLines,
  listAccounts,
  listLastTransactionDates,
  openAppDatabase,
  updateHomePeriod,
  type Account,
} from '@/storage/local';
import { getUserProfile } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { type MoneyColorRole } from '@/ui/presentation';
import { colors } from '@/ui/theme/tokens';

export const HOME_PERIOD_OPTIONS: {
  key: HomePeriodMode;
  title: string;
}[] = [
  { key: 'day', title: 'Day' },
  { key: 'week', title: 'Week' },
  { key: 'month', title: 'Month' },
  { key: 'year', title: 'Current financial year' },
  { key: 'custom', title: 'Custom range' },
  { key: 'all_time', title: 'All time' },
];

export function moneyColor(role: MoneyColorRole): string {
  if (role === 'positive') return colors.moneyPositive;
  if (role === 'negative') return colors.moneyNegative;
  return colors.textPrimary;
}

export type HomeSummaryWidget = {
  id: string;
  label: string;
  amountMinor: number;
  hint: string;
};

export type HomeAccountBalance = {
  account: Account;
  balance: number;
};

type HomeOverviewState = {
  accounts: Account[];
  lastTxnById: Map<string, string>;
  balancesById: Map<string, number>;
  periodStatLines: Awaited<ReturnType<typeof listAccountPeriodStatLines>>;
  currencySymbol: string;
  dateDisplayFormat: DateDisplayFormat;
  amountDisplayFormat: AmountDisplayFormat;
  fyStartMonth: number;
  period: HomePeriodState;
  /** True only during the first bootstrap; refreshes keep the settled UI painted. */
  loading: boolean;
  hasLoadedOnce: boolean;
  error: string | null;
};

export function useHomeOverview() {
  const { userId } = useDataMode();
  const persistTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [state, setState] = useState<HomeOverviewState>({
    accounts: [],
    lastTxnById: new Map(),
    balancesById: new Map(),
    periodStatLines: [],
    currencySymbol: '₹',
    dateDisplayFormat: DEFAULT_DATE_DISPLAY_FORMAT,
    amountDisplayFormat: DEFAULT_AMOUNT_DISPLAY_FORMAT,
    fyStartMonth: DEFAULT_FY_START_MONTH,
    period: defaultHomePeriodState(),
    loading: true,
    hasLoadedOnce: false,
    error: null,
  });

  const load = useCallback(async () => {
    if (!userId) {
      setState((s) => ({
        ...s,
        loading: false,
        error: 'Profile not ready. Restart the app and try again.',
      }));
      return;
    }
    // Spinner only before the first successful paint — later focuses refresh in place.
    setState((s) => ({
      ...s,
      loading: !s.hasLoadedOnce,
      error: s.hasLoadedOnce ? s.error : null,
    }));
    try {
      const db = await openAppDatabase();
      const [accounts, lastDates, profile] = await Promise.all([
        listAccounts(db, userId),
        listLastTransactionDates(db, userId),
        getUserProfile(db, userId),
      ]);
      const [balancesById, periodStatLines] = await Promise.all([
        listAccountCurrentBalances(db, userId, accounts),
        listAccountPeriodStatLines(db, userId, accounts),
      ]);
      setState({
        accounts,
        lastTxnById: lastDates,
        balancesById,
        periodStatLines,
        currencySymbol: profile?.currencySymbol ?? '₹',
        dateDisplayFormat:
          profile?.dateDisplayFormat ?? DEFAULT_DATE_DISPLAY_FORMAT,
        amountDisplayFormat:
          profile?.amountDisplayFormat ?? DEFAULT_AMOUNT_DISPLAY_FORMAT,
        fyStartMonth: profile?.fyStartMonth ?? DEFAULT_FY_START_MONTH,
        period: profile?.homePeriod ?? defaultHomePeriodState(),
        loading: false,
        hasLoadedOnce: true,
        error: null,
      });
    } catch (e) {
      setState((s) => ({
        ...s,
        loading: false,
        error: e instanceof Error ? e.message : 'Could not load home.',
      }));
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const persistPeriod = useCallback(
    (next: HomePeriodState) => {
      if (!userId) return;
      if (persistTimer.current) clearTimeout(persistTimer.current);
      // Debounce rapid stepper taps.
      persistTimer.current = setTimeout(() => {
        void (async () => {
          try {
            const db = await openAppDatabase();
            await updateHomePeriod(db, userId, next);
          } catch {
            // Non-fatal — in-memory period still drives stats this session.
          }
        })();
      }, 250);
    },
    [userId],
  );

  const setPeriod = useCallback(
    (next: HomePeriodState) => {
      setState((s) => ({ ...s, period: next }));
      persistPeriod(next);
    },
    [persistPeriod],
  );

  const selectMode = useCallback(
    (mode: HomePeriodMode) => {
      setState((s) => {
        // Fresh `today` each pick — day/week/month/FY windows re-centre on now.
        // `previous` is only used to keep a valid custom range.
        const next = homePeriodStateForMode(mode, {
          today: new Date(),
          previous: s.period,
          fyStartMonth: s.fyStartMonth,
        });
        persistPeriod(next);
        return { ...s, period: next };
      });
    },
    [persistPeriod],
  );

  const stepPeriod = useCallback(
    (direction: 1 | -1) => {
      setState((s) => {
        const next = stepHomePeriod(s.period, direction, s.fyStartMonth);
        persistPeriod(next);
        return { ...s, period: next };
      });
    },
    [persistPeriod],
  );

  const setCustomRange = useCallback(
    (startIso: string, endIso: string) => {
      const next: HomePeriodState = {
        mode: 'custom',
        startIso,
        endIso,
      };
      setPeriod(next);
    },
    [setPeriod],
  );

  const balances = useMemo(
    (): HomeAccountBalance[] =>
      state.accounts.map((a) => ({
        account: a,
        balance: state.balancesById.get(a.id) ?? a.openingBalanceMinor,
      })),
    [state.accounts, state.balancesById],
  );

  const periodWindow = useMemo(
    () => resolveHomePeriodWindow(state.period, state.fyStartMonth),
    [state.period, state.fyStartMonth],
  );

  const periodLabel = useMemo(
    () =>
      formatHomePeriodLabel(
        state.period,
        periodWindow,
        state.dateDisplayFormat,
        state.fyStartMonth,
      ),
    [
      state.period,
      periodWindow,
      state.dateDisplayFormat,
      state.fyStartMonth,
    ],
  );

  const periodStatsByAccountId = useMemo((): Map<
    string,
    LedgerPeriodTotals
  > => {
    return aggregatePeriodStatsByAccount(
      state.periodStatLines,
      state.accounts.map((a) => a.id),
      periodWindow,
    );
  }, [state.accounts, state.periodStatLines, periodWindow]);

  const liquidTotal = useMemo(
    () =>
      balances
        .filter((b) => !b.account.isCreditCard)
        .reduce((sum, b) => sum + b.balance, 0),
    [balances],
  );

  const cardTotal = useMemo(
    () =>
      balances
        .filter((b) => b.account.isCreditCard)
        .reduce((sum, b) => sum + b.balance, 0),
    [balances],
  );

  const allTotal = useMemo(
    () => balances.reduce((sum, b) => sum + b.balance, 0),
    [balances],
  );

  const periodIncomeTotal = useMemo(() => {
    let sum = 0;
    for (const stats of periodStatsByAccountId.values()) {
      sum += stats.incomeMinor;
    }
    return sum;
  }, [periodStatsByAccountId]);

  const widgets = useMemo((): HomeSummaryWidget[] => {
    return [
      {
        id: 'liquid',
        label: 'Liquid',
        amountMinor: liquidTotal,
        hint: 'Bank · cash · wallet',
      },
      {
        id: 'cards',
        label: 'Cards',
        amountMinor: cardTotal,
        hint: 'Credit outstanding',
      },
      {
        id: 'total',
        label: 'All accounts',
        amountMinor: allTotal,
        hint: 'Liquid + cards',
      },
      {
        id: 'period-income',
        label: 'Period income',
        amountMinor: periodIncomeTotal,
        hint: periodLabel,
      },
    ];
  }, [liquidTotal, cardTotal, allTotal, periodIncomeTotal, periodLabel]);

  return {
    ...state,
    balances,
    periodStatsByAccountId,
    periodWindow,
    periodLabel,
    widgets,
    setPeriod,
    selectMode,
    stepPeriod,
    setCustomRange,
    emptyStats: emptyLedgerPeriodTotals(),
    reload: load,
  };
}
