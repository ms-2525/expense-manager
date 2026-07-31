import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';

import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  homePeriodRange,
  isoDateInInclusiveRange,
  type DateDisplayFormat,
  type HomePeriodKey,
} from '@/domain/dates';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  emptyLedgerPeriodTotals,
  summarizeLedgerLines,
  type AmountDisplayFormat,
  type LedgerPeriodTotals,
} from '@/domain/money';
import {
  listAccountCurrentBalances,
  listAccountPeriodStatLines,
  listAccounts,
  listLastTransactionDates,
  openAppDatabase,
  type Account,
} from '@/storage/local';
import { getUserProfile } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { type MoneyColorRole } from '@/ui/presentation';
import { colors } from '@/ui/theme/tokens';

export const HOME_PERIOD_OPTIONS: { key: HomePeriodKey; title: string }[] = [
  { key: 'day', title: 'Today' },
  { key: 'week', title: 'This week' },
  { key: 'month', title: 'This month' },
  { key: 'year', title: 'Financial year' },
];

export function periodDisplayLabel(key: HomePeriodKey): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.toLocaleString('en-US', { month: 'short' });
  switch (key) {
    case 'day': {
      const day = now.toLocaleString('en-US', {
        day: 'numeric',
        month: 'short',
      });
      return `Today · ${day} ${year}`;
    }
    case 'week':
      return `This week · Mon start`;
    case 'month':
      return `This month · ${month} ${year}`;
    case 'year': {
      const fyStart = now.getMonth() >= 3 ? year : year - 1;
      return `FY ${fyStart}–${String(fyStart + 1).slice(2)}`;
    }
    default:
      return 'This month';
  }
}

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
  loading: boolean;
  error: string | null;
};

export function useHomeOverview(period: HomePeriodKey) {
  const { userId } = useDataMode();

  const [state, setState] = useState<HomeOverviewState>({
    accounts: [],
    lastTxnById: new Map(),
    balancesById: new Map(),
    periodStatLines: [],
    currencySymbol: '₹',
    dateDisplayFormat: DEFAULT_DATE_DISPLAY_FORMAT,
    amountDisplayFormat: DEFAULT_AMOUNT_DISPLAY_FORMAT,
    loading: true,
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
    setState((s) => ({ ...s, loading: true, error: null }));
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
        loading: false,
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

  const balances = useMemo(
    (): HomeAccountBalance[] =>
      state.accounts.map((a) => ({
        account: a,
        balance: state.balancesById.get(a.id) ?? a.openingBalanceMinor,
      })),
    [state.accounts, state.balancesById],
  );

  const periodRange = useMemo(() => homePeriodRange(period), [period]);

  const periodStatsByAccountId = useMemo(() => {
    const map = new Map<string, LedgerPeriodTotals>();
    for (const account of state.accounts) {
      const lines = state.periodStatLines.filter(
        (l) =>
          l.accountId === account.id &&
          isoDateInInclusiveRange(
            l.transactionDate,
            periodRange.startIso,
            periodRange.endIso,
          ),
      );
      map.set(
        account.id,
        lines.length === 0
          ? emptyLedgerPeriodTotals()
          : summarizeLedgerLines(lines),
      );
    }
    return map;
  }, [state.accounts, state.periodStatLines, periodRange]);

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
        hint: periodDisplayLabel(period),
      },
    ];
  }, [liquidTotal, cardTotal, allTotal, periodIncomeTotal, period]);

  return {
    ...state,
    balances,
    periodStatsByAccountId,
    widgets,
    reload: load,
  };
}
