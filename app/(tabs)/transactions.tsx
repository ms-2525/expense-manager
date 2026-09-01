/**
 * Global recent transactions tab — day-sectioned list matching account ledger
 * chrome (Option E), with account labels on cards and no running balance.
 * Soft-paints last session list; always revalidates on focus (epoch-safe).
 */

import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  type DateDisplayFormat,
} from '@/domain/dates';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  globalListDayDeltaMinor,
  globalListDayTotalsFromSignedRows,
  type AmountDisplayFormat,
  type LedgerPeriodTotals,
} from '@/domain/money';
import {
  getPaintEpoch,
  listGlobalDayTotalsForIsoDates,
  listGlobalRecentTransactions,
  openAppDatabase,
  readGlobalRecentPaintCache,
  writeGlobalRecentPaintCache,
  type GlobalRecentTransaction,
} from '@/storage/local';
import { getUserProfile } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';
import {
  AppHeader,
  HeaderIconButton,
} from '@/ui/components/AppHeader';
import { tabBarAccent } from '@/ui/components/tabBarPaint';
import { EmptyState } from '@/ui/components/EmptyState';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { useTabBarScrollPadding } from '@/ui/components/FloatingTabBar';
import { buildDaySections } from '@/ui/components/ledgerDaySections';
import {
  LedgerDaySectionList,
  LedgerDaySectionListEmpty,
} from '@/ui/components/LedgerDaySectionList';
import { LedgerLoadNextButton } from '@/ui/components/LedgerLoadNextButton';
import { RECENT_TXN_PAGE_SIZE } from '@/ui/components/recentTxnPaging';
import { Screen } from '@/ui/components/Screen';
import { GlobalTransactionLedgerCard } from '@/ui/components/GlobalTransactionLedgerCard';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { useSoftRefreshLoading } from '@/ui/hooks/useSoftRefreshLoading';
import { useRestoreTxnListScroll } from '@/ui/analysis/useRestoreTxnListScroll';
import { listRefreshPaint } from '@/ui/presentation/listRefreshPaint';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

const GLOBAL_TXN_PAINT_KEY = 'global-transactions';

type GlobalLedgerLine = GlobalRecentTransaction & {
  deltaMinor: number;
};

function toLedgerLine(row: GlobalRecentTransaction): GlobalLedgerLine {
  return {
    ...row,
    // Day header net: transfers are 0 (wallet-neutral); still counted by type.
    deltaMinor: globalListDayDeltaMinor(row.type, row.amountMinor),
  };
}

export default function TransactionsTabScreen() {
  const router = useRouter();
  const { userId } = useDataMode();
  const tabBarScrollPad = useTabBarScrollPadding();

  const paintOnMount = userId ? readGlobalRecentPaintCache(userId) : null;

  const [rows, setRows] = useState<GlobalRecentTransaction[]>(
    () => paintOnMount?.rows ?? [],
  );
  const [currencySymbol, setCurrencySymbol] = useState(
    () => paintOnMount?.currencySymbol ?? '₹',
  );
  const [amountDisplayFormat, setAmountDisplayFormat] =
    useState<AmountDisplayFormat>(
      () => paintOnMount?.amountDisplayFormat ?? DEFAULT_AMOUNT_DISPLAY_FORMAT,
    );
  const [dateDisplayFormat, setDateDisplayFormat] =
    useState<DateDisplayFormat>(
      () => paintOnMount?.dateDisplayFormat ?? DEFAULT_DATE_DISPLAY_FORMAT,
    );
  const { loading, setLoading, beginSoftLoad, markSoftPainted } =
    useSoftRefreshLoading(paintOnMount == null);
  const listRef = useRef<{
    scrollToOffset?: (opts: { offset: number; animated?: boolean }) => void;
  } | null>(null);
  const txnListScroll = useRestoreTxnListScroll();
  const [error, setError] = useState<string | null>(null);
  const [limit, setLimit] = useState(
    () => paintOnMount?.limit ?? RECENT_TXN_PAGE_SIZE,
  );
  const [hasMore, setHasMore] = useState(
    () => paintOnMount?.hasMore ?? false,
  );
  const [dayTotals, setDayTotals] = useState<Map<string, LedgerPeriodTotals>>(
    () =>
      paintOnMount?.dayTotals ??
      globalListDayTotalsFromSignedRows(
        (paintOnMount?.rows ?? []).map((r) => ({
          transactionDate: r.transactionDate,
          type: r.type,
          amountMinor: r.amountMinor,
        })),
      ),
  );

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      setError('Profile not ready.');
      return;
    }
    beginSoftLoad(GLOBAL_TXN_PAINT_KEY);
    setError(null);

    const maxAttempts = 3;
    try {
      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        const epoch = getPaintEpoch();
        const db = await openAppDatabase();
        const [profile, list] = await Promise.all([
          getUserProfile(db, userId),
          listGlobalRecentTransactions(db, userId, { limit: limit + 1 }),
        ]);
        if (getPaintEpoch() !== epoch) continue;

        const nextCurrency = profile?.currencySymbol ?? currencySymbol;
        const nextAmount =
          profile?.amountDisplayFormat ?? amountDisplayFormat;
        const nextDate = profile?.dateDisplayFormat ?? dateDisplayFormat;
        const nextHasMore = list.length > limit;
        const nextRows = list.slice(0, limit);
        const nextDayTotals = await listGlobalDayTotalsForIsoDates(
          db,
          userId,
          nextRows.map((r) => r.transactionDate),
        );
        if (getPaintEpoch() !== epoch) continue;

        const wrote = writeGlobalRecentPaintCache(
          userId,
          {
            rows: nextRows,
            limit,
            hasMore: nextHasMore,
            currencySymbol: nextCurrency,
            dateDisplayFormat: nextDate,
            amountDisplayFormat: nextAmount,
            dayTotals: nextDayTotals,
          },
          epoch,
        );
        if (!wrote) continue;

        if (profile) {
          setCurrencySymbol(profile.currencySymbol);
          setAmountDisplayFormat(profile.amountDisplayFormat);
          setDateDisplayFormat(profile.dateDisplayFormat);
        }
        setHasMore(nextHasMore);
        setRows(nextRows);
        setDayTotals(nextDayTotals);
        markSoftPainted(GLOBAL_TXN_PAINT_KEY);
        break;
      }
    } catch (e) {
      setError(
        e instanceof Error ? e.message : 'Could not load transactions.',
      );
    } finally {
      setLoading(false);
    }
  }, [
    userId,
    limit,
    currencySymbol,
    amountDisplayFormat,
    dateDisplayFormat,
    beginSoftLoad,
    markSoftPainted,
    setLoading,
  ]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const lines = useMemo(() => rows.map(toLedgerLine), [rows]);

  const sections = useMemo(
    () => buildDaySections(lines, dayTotals, dateDisplayFormat),
    [lines, dayTotals, dateDisplayFormat],
  );

  const paint = listRefreshPaint({
    loading: loading && rows.length === 0,
    error,
    rowCount: rows.length,
  });

  return (
    <Screen edges={['top', 'left', 'right']}>
      <AppHeader
        title="Global Transactions"
        titleColor={tabBarAccent('transactions')}
        right={
          <>
            <HeaderIconButton
              icon="add-outline"
              accessibilityLabel="Add transaction"
              onPress={() => router.push('/transactions/new' as Href)}
            />
            <HeaderIconButton
              icon="search-outline"
              accessibilityLabel="Search transactions"
              onPress={() => router.push('/transactions/search' as Href)}
            />
          </>
        }
      />

      {paint === 'loading' ? (
        <View style={styles.centered}>
          <LoadingSpinner />
        </View>
      ) : paint === 'error' ? (
        <View style={styles.centered}>
          <LoadErrorState
            title="Could not load transactions"
            body={error ?? 'Could not load transactions.'}
            onRetry={() => void load()}
          />
        </View>
      ) : (
        <>
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <LedgerDaySectionList
          ref={listRef as never}
          sections={sections}
          keyExtractor={(item) => item.id}
          bleedHorizontal
          currencySymbol={currencySymbol}
          amountDisplayFormat={amountDisplayFormat}
          onScroll={txnListScroll.handleScroll}
          onContentSizeChange={(_width, height) => {
            txnListScroll.tryRestore((y) => {
              listRef.current?.scrollToOffset?.({
                offset: y,
                animated: false,
              });
            }, height);
          }}
          contentContainerStyle={{
            paddingBottom: tabBarScrollPad,
            flexGrow: 1,
          }}
          ListEmptyComponent={
            <LedgerDaySectionListEmpty>
              <EmptyState
                icon="receipt-outline"
                title="No transactions yet"
                body="Add income, expense, or a transfer to get started."
                actionLabel="Add a new transaction"
                onAction={() => router.push('/transactions/new' as Href)}
              />
            </LedgerDaySectionListEmpty>
          }
          ListFooterComponent={
            hasMore ? (
              <LedgerLoadNextButton
                onPress={() => setLimit((n) => n + RECENT_TXN_PAGE_SIZE)}
              />
            ) : null
          }
          renderItem={({ item }) => (
            <GlobalTransactionLedgerCard
              item={item}
              currencySymbol={currencySymbol}
              amountDisplayFormat={amountDisplayFormat}
              onPress={() => {
                txnListScroll.captureBeforePush();
                router.push(`/transactions/${item.id}` as Href);
              }}
            />
          )}
        />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space[24],
  },
  error: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
    marginBottom: space[8],
  },
});
