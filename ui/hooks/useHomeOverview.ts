import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';

import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  DEFAULT_FY_START_MONTH,
  clampHomePeriodStateToBounds,
  defaultHomePeriodState,
  formatHomePeriodLabel,
  homePeriodCanStepInDirection,
  homePeriodStateForMode,
  resolveHomePeriodDataBounds,
  resolveHomePeriodWindow,
  snapHomePeriodToLatestData,
  stepHomePeriodWithinBounds,
  todayIsoLocal,
  type DateDisplayFormat,
  type HomePeriodDataBounds,
  type HomePeriodMode,
  type HomePeriodState,
} from '@/domain/dates';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  emptyHomePeriodFlowTotals,
  summarizeAccountPeriodFlowInWindow,
  summarizeBalancePolarityAsOfPeriodEnd,
  summarizePeriodFlowInWindow,
  type AmountDisplayFormat,
  type HomePeriodFlowTotals,
} from '@/domain/money';
import type { HubWarningKind } from '@/domain/creditCardStatus';
import {
  groupAccountsByTypeOrder,
  partitionAccountsByArchived,
  type AccountTypeGroup,
} from '@/domain/accounts';
import {
  getPaintEpoch,
  listAccountTypes,
  listAccountsIncludingArchived,
  listHomeAccountMoneyData,
  loadCreditCardStatusList,
  openAppDatabase,
  readHomeMoneyPaintCache,
  updateHomePeriod,
  withPaintLoadTiming,
  writeHomeMoneyPaintCache,
  type Account,
  type AccountTypeRow,
  type HomeAccountMoneyData,
  type HomeMoneyPaintCache,
} from '@/storage/local';
import { getUserProfile } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { hubWarningKind } from '@/ui/cards/hubDueSoon';
import { type MoneyColorRole } from '@/ui/presentation';

function stateFromPaint(paint: HomeMoneyPaintCache): HomeOverviewState {
  return {
    accounts: paint.accounts,
    accountTypes: paint.accountTypes,
    groupAccountsByType: paint.groupAccountsByType,
    lastTxnById: paint.lastTxnById,
    lastTxnReconciledById: paint.lastTxnReconciledById ?? new Map(),
    cardWarningByAccountId: paint.cardWarningByAccountId ?? new Map(),
    balancesById: paint.balancesById,
    periodStatLines: paint.periodStatLines,
    currencySymbol: paint.currencySymbol,
    dateDisplayFormat: paint.dateDisplayFormat,
    amountDisplayFormat: paint.amountDisplayFormat,
    fyStartMonth: paint.fyStartMonth,
    period: paint.period,
    loading: false,
    hasLoadedOnce: true,
    error: null,
  };
}

function emptyHomeState(): HomeOverviewState {
  return {
    accounts: [],
    accountTypes: [],
    groupAccountsByType: false,
    lastTxnById: new Map(),
    lastTxnReconciledById: new Map(),
    cardWarningByAccountId: new Map(),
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
  };
}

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

/** One stat cell inside a full-width Home summary card. */
export type HomeSummaryStat = {
  id: string;
  label: string;
  amountMinor: number;
  /**
   * Secondary line under amount.
   * - balances page: account count (+ve / −ve accounts)
   * - period page: txn count
   */
  subCount?: number;
  subCountKind?: 'account' | 'txn';
  /** Force amount colour; default = from amount sign. */
  amountTone?: MoneyColorRole;
};

/** One swipe page = one card with three stats. */
export type HomeSummaryPage = {
  id: string;
  stats: HomeSummaryStat[];
};

/** @deprecated Use HomeSummaryStat — kept for any external imports. */
export type HomeSummaryWidget = HomeSummaryStat;

export type HomeAccountBalance = {
  account: Account;
  balance: number;
};

type HomeOverviewState = {
  accounts: Account[];
  accountTypes: AccountTypeRow[];
  groupAccountsByType: boolean;
  lastTxnById: Map<string, string>;
  lastTxnReconciledById: Map<string, boolean>;
  cardWarningByAccountId: Map<string, HubWarningKind>;
  balancesById: Map<string, number>;
  periodStatLines: HomeAccountMoneyData['periodStatLines'];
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
  /**
   * True once the user changes the period control. Prevents a slow first `load()`
   * (or focus refresh) from overwriting their pick with the profile default.
   */
  const periodTouchedRef = useRef(false);

  const [state, setState] = useState<HomeOverviewState>(() => {
    if (!userId) return emptyHomeState();
    const paint = readHomeMoneyPaintCache(userId);
    return paint ? stateFromPaint(paint) : emptyHomeState();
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
    // Soft-seed from session paint if state was cold but cache exists
    // (e.g. remount after invalidate cleared React state only).
    setState((s) => {
      if (s.hasLoadedOnce) {
        return {
          ...s,
          loading: false,
          error: s.error,
        };
      }
      const paint = readHomeMoneyPaintCache(userId);
      if (paint) return stateFromPaint(paint);
      return { ...s, loading: true, error: null };
    });

    const maxAttempts = 3;
    try {
      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        const epoch = getPaintEpoch();
        const applied = await withPaintLoadTiming('home-overview', async () => {
          const db = await openAppDatabase();
          const [accounts, accountTypes, profile, cardStatuses] =
            await Promise.all([
              listAccountsIncludingArchived(db, userId),
              listAccountTypes(db, userId),
              getUserProfile(db, userId),
              // Badge warning only — never fail Home if card status cannot load.
              loadCreditCardStatusList(db, userId).catch(() => null),
            ]);
          const cardWarningByAccountId = new Map<string, HubWarningKind>();
          for (const card of cardStatuses?.cards ?? []) {
            const kind = hubWarningKind(card.hub);
            if (kind) cardWarningByAccountId.set(card.hub.accountId, kind);
          }
          // Slim money projection: balances + period stats + last-txn meta.
          const {
            balancesById,
            periodStatLines,
            lastTxnDateById,
            lastTxnReconciledById,
          } = await listHomeAccountMoneyData(db, userId, accounts);
          const fyStartMonth = profile?.fyStartMonth ?? DEFAULT_FY_START_MONTH;
          const liveIds = new Set(
            accounts.filter((a) => !a.isArchived).map((a) => a.id),
          );
          const dataBounds = resolveHomePeriodDataBounds({
            openingAsOfDates: accounts
              .filter((a) => !a.isArchived)
              .map((a) => a.openingAsOfDate),
            transactionDates: periodStatLines
              .filter((l) => liveIds.has(l.accountId))
              .map((l) => l.transactionDate),
            todayIso: todayIsoLocal(),
          });

          // Epoch advanced mid-flight — do not apply pre-write books.
          if (getPaintEpoch() !== epoch) return false;

          let wrote = false;
          setState((s) => {
            const fresh = !periodTouchedRef.current && !s.hasLoadedOnce;
            const saved = fresh
              ? (profile?.homePeriod ?? defaultHomePeriodState())
              : s.period;
            // Cold start: dated modes jump forward to the latest books day
            // (Sep stays Sep only when nothing newer exists). In-session
            // picks/steppers are never overwritten here.
            const rawPeriod = fresh
              ? snapHomePeriodToLatestData(saved, dataBounds, fyStartMonth)
              : saved;
            const period = clampHomePeriodStateToBounds(
              rawPeriod,
              dataBounds,
              fyStartMonth,
            );
            const next: HomeOverviewState = {
              accounts,
              accountTypes,
              groupAccountsByType: profile?.groupAccountsByType ?? false,
              lastTxnById: lastTxnDateById,
              lastTxnReconciledById,
              cardWarningByAccountId,
              balancesById,
              periodStatLines,
              currencySymbol: profile?.currencySymbol ?? '₹',
              dateDisplayFormat:
                profile?.dateDisplayFormat ?? DEFAULT_DATE_DISPLAY_FORMAT,
              amountDisplayFormat:
                profile?.amountDisplayFormat ?? DEFAULT_AMOUNT_DISPLAY_FORMAT,
              fyStartMonth,
              period,
              loading: false,
              hasLoadedOnce: true,
              error: null,
            };
            wrote = writeHomeMoneyPaintCache(
              userId,
              {
                accounts: next.accounts,
                accountTypes: next.accountTypes,
                groupAccountsByType: next.groupAccountsByType,
                balancesById: next.balancesById,
                periodStatLines: next.periodStatLines,
                lastTxnById: next.lastTxnById,
                lastTxnReconciledById: next.lastTxnReconciledById,
                cardWarningByAccountId: next.cardWarningByAccountId,
                currencySymbol: next.currencySymbol,
                dateDisplayFormat: next.dateDisplayFormat,
                amountDisplayFormat: next.amountDisplayFormat,
                fyStartMonth: next.fyStartMonth,
                period: next.period,
              },
              epoch,
            );
            // Refuse: keep prior settled UI; outer loop retries revalidate.
            if (!wrote) return s;
            return next;
          });
          return wrote;
        });
        if (applied) return;
      }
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

  const { active: liveAccounts, archived: archivedAccounts } = useMemo(
    () => partitionAccountsByArchived(state.accounts),
    [state.accounts],
  );

  const liveAccountIds = useMemo(
    () => new Set(liveAccounts.map((a) => a.id)),
    [liveAccounts],
  );

  const livePeriodStatLines = useMemo(
    () =>
      state.periodStatLines.filter((line) => liveAccountIds.has(line.accountId)),
    [state.periodStatLines, liveAccountIds],
  );

  const dataBounds = useMemo((): HomePeriodDataBounds => {
    return resolveHomePeriodDataBounds({
      openingAsOfDates: liveAccounts.map((a) => a.openingAsOfDate),
      transactionDates: livePeriodStatLines.map((l) => l.transactionDate),
      todayIso: todayIsoLocal(),
    });
  }, [liveAccounts, livePeriodStatLines]);

  const applyPeriod = useCallback(
    (next: HomePeriodState) => {
      periodTouchedRef.current = true;
      setState((s) => {
        const live = s.accounts.filter((a) => !a.isArchived);
        const liveIds = new Set(live.map((a) => a.id));
        const bounds = resolveHomePeriodDataBounds({
          openingAsOfDates: live.map((a) => a.openingAsOfDate),
          transactionDates: s.periodStatLines
            .filter((l) => liveIds.has(l.accountId))
            .map((l) => l.transactionDate),
          todayIso: todayIsoLocal(),
        });
        const clamped = clampHomePeriodStateToBounds(
          next,
          bounds,
          s.fyStartMonth,
        );
        persistPeriod(clamped);
        return { ...s, period: clamped };
      });
    },
    [persistPeriod],
  );

  const setPeriod = useCallback(
    (next: HomePeriodState) => {
      applyPeriod(next);
    },
    [applyPeriod],
  );

  const selectMode = useCallback(
    (mode: HomePeriodMode) => {
      setState((s) => {
        // Fresh `today` each pick — day/week/month/FY windows re-centre on now,
        // then clamp into books so empty future / pre-opening windows are blocked.
        const live = s.accounts.filter((a) => !a.isArchived);
        const liveIds = new Set(live.map((a) => a.id));
        const bounds = resolveHomePeriodDataBounds({
          openingAsOfDates: live.map((a) => a.openingAsOfDate),
          transactionDates: s.periodStatLines
            .filter((l) => liveIds.has(l.accountId))
            .map((l) => l.transactionDate),
          todayIso: todayIsoLocal(),
        });
        const next = clampHomePeriodStateToBounds(
          homePeriodStateForMode(mode, {
            today: new Date(),
            previous: s.period,
            fyStartMonth: s.fyStartMonth,
          }),
          bounds,
          s.fyStartMonth,
        );
        periodTouchedRef.current = true;
        persistPeriod(next);
        return { ...s, period: next };
      });
    },
    [persistPeriod],
  );

  const stepPeriod = useCallback(
    (direction: 1 | -1) => {
      setState((s) => {
        const live = s.accounts.filter((a) => !a.isArchived);
        const liveIds = new Set(live.map((a) => a.id));
        const bounds = resolveHomePeriodDataBounds({
          openingAsOfDates: live.map((a) => a.openingAsOfDate),
          transactionDates: s.periodStatLines
            .filter((l) => liveIds.has(l.accountId))
            .map((l) => l.transactionDate),
          todayIso: todayIsoLocal(),
        });
        const next = stepHomePeriodWithinBounds(
          s.period,
          direction,
          bounds,
          s.fyStartMonth,
        );
        periodTouchedRef.current = true;
        persistPeriod(next);
        return { ...s, period: next };
      });
    },
    [persistPeriod],
  );

  const setCustomRange = useCallback(
    (startIso: string, endIso: string) => {
      applyPeriod({
        mode: 'custom',
        startIso,
        endIso,
      });
    },
    [applyPeriod],
  );

  const canStepBack = useMemo(
    () =>
      homePeriodCanStepInDirection(
        state.period,
        -1,
        dataBounds,
        state.fyStartMonth,
      ),
    [state.period, state.fyStartMonth, dataBounds],
  );

  const canStepForward = useMemo(
    () =>
      homePeriodCanStepInDirection(
        state.period,
        1,
        dataBounds,
        state.fyStartMonth,
      ),
    [state.period, state.fyStartMonth, dataBounds],
  );

  const balances = useMemo(
    (): HomeAccountBalance[] =>
      liveAccounts.map((a) => ({
        account: a,
        balance: state.balancesById.get(a.id) ?? a.openingBalanceMinor,
      })),
    [liveAccounts, state.balancesById],
  );

  const archivedBalances = useMemo(
    (): HomeAccountBalance[] =>
      archivedAccounts.map((a) => ({
        account: a,
        balance: state.balancesById.get(a.id) ?? a.openingBalanceMinor,
      })),
    [archivedAccounts, state.balancesById],
  );

  /**
   * When groupAccountsByType is on: used types only (+ No type last).
   * Empty when preference is off (Home renders the flat balances list).
   */
  const balanceGroups = useMemo((): AccountTypeGroup<HomeAccountBalance>[] => {
    if (!state.groupAccountsByType) return [];
    return groupAccountsByTypeOrder(liveAccounts, state.accountTypes).map(
      (group) => ({
        key: group.key,
        label: group.label,
        items: group.items.map((account) => ({
          account,
          balance:
            state.balancesById.get(account.id) ?? account.openingBalanceMinor,
        })),
      }),
    );
  }, [
    state.groupAccountsByType,
    liveAccounts,
    state.accountTypes,
    state.balancesById,
  ]);

  /**
   * Stable string key so memoized widget stats always recompute when the
   * dropdown / steppers change the active window (not only object identity).
   */
  const periodKey = useMemo(() => {
    const p = state.period;
    if (p.mode === 'all_time') return 'all_time';
    if (p.mode === 'custom') return `custom:${p.startIso}:${p.endIso}`;
    return `${p.mode}:${p.anchorIso}`;
  }, [state.period]);

  const periodWindow = useMemo(
    () => resolveHomePeriodWindow(state.period, state.fyStartMonth),
    [periodKey, state.period, state.fyStartMonth],
  );

  const periodLabel = useMemo(
    () =>
      formatHomePeriodLabel(
        state.period,
        periodWindow,
        state.dateDisplayFormat,
        state.fyStartMonth,
      ),
    [state.period, periodWindow, state.dateDisplayFormat, state.fyStartMonth],
  );

  const periodStatsByAccountId = useMemo((): Map<
    string,
    HomePeriodFlowTotals
  > => {
    const map = new Map<string, HomePeriodFlowTotals>();
    for (const account of state.accounts) {
      map.set(
        account.id,
        summarizeAccountPeriodFlowInWindow(
          state.periodStatLines,
          account.id,
          periodWindow,
        ),
      );
    }
    return map;
  }, [state.accounts, state.periodStatLines, periodWindow, periodKey]);

  /** Page 1 — balances as of selected period end (pure helper). */
  const balancePolarity = useMemo(
    () =>
      summarizeBalancePolarityAsOfPeriodEnd(
        liveAccounts.map((a) => ({
          id: a.id,
          openingBalanceMinor: a.openingBalanceMinor,
          openingAsOfDate: a.openingAsOfDate,
        })),
        livePeriodStatLines,
        periodWindow,
      ),
    [liveAccounts, livePeriodStatLines, periodWindow, periodKey],
  );

  /** Page 2 — income / expense / transfer strictly inside the window. */
  const periodFlowTotals = useMemo(
    () => summarizePeriodFlowInWindow(livePeriodStatLines, periodWindow),
    [livePeriodStatLines, periodWindow, periodKey],
  );

  const summaryPages = useMemo((): HomeSummaryPage[] => {
    return [
      {
        id: 'balances',
        stats: [
          {
            id: 'balance',
            label: 'Balance',
            amountMinor: balancePolarity.positiveMinor,
            subCount: balancePolarity.positiveAccounts,
            subCountKind: 'account',
            amountTone: 'positive',
          },
          {
            id: 'outstanding',
            label: 'Outstanding',
            amountMinor: balancePolarity.negativeMinor,
            subCount: balancePolarity.negativeAccounts,
            subCountKind: 'account',
            amountTone: 'negative',
          },
          {
            id: 'net',
            label: 'Net',
            amountMinor: balancePolarity.netMinor,
            subCount: balancePolarity.totalAccounts,
            subCountKind: 'account',
          },
        ],
      },
      {
        id: 'period-flow',
        stats: [],
      },
    ];
  }, [balancePolarity, periodKey]);

  return {
    ...state,
    balances,
    archivedBalances,
    balanceGroups,
    periodStatsByAccountId,
    periodWindow,
    periodLabel,
    /** Stable id for the active period — remount widget UI when it changes. */
    periodKey,
    /** Inclusive books span for steppers + custom date pickers. */
    dataBounds,
    canStepBack,
    canStepForward,
    periodFlowTotals,
    summaryPages,
    setPeriod,
    selectMode,
    stepPeriod,
    setCustomRange,
    emptyStats: emptyHomePeriodFlowTotals(),
    reload: load,
  };
}
