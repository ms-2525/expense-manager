/**
 * Global recent transactions tab — day-sectioned list matching account ledger
 * chrome (Option E), with account labels on cards and no running balance.
 * Soft-paints last session list; always revalidates on focus (epoch-safe).
 */

import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  type DateDisplayFormat,
} from '@/domain/dates';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  totalsByIsoDate,
  type AmountDisplayFormat,
} from '@/domain/money';
import {
  getPaintEpoch,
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
import { EmptyState } from '@/ui/components/EmptyState';
import { useTabBarScrollPadding } from '@/ui/components/FloatingTabBar';
import { buildDaySections } from '@/ui/components/ledgerDaySections';
import {
  LedgerDaySectionList,
  LedgerDaySectionListEmpty,
} from '@/ui/components/LedgerDaySectionList';
import { LedgerLoadNextButton } from '@/ui/components/LedgerLoadNextButton';
import { RECENT_TXN_PAGE_SIZE } from '@/ui/components/recentTxnPaging';
import { Screen } from '@/ui/components/Screen';
import { TransactionLedgerCard } from '@/ui/components/TransactionLedgerCard';
import { useSoftRefreshLoading } from '@/ui/hooks/useSoftRefreshLoading';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

const GLOBAL_TXN_PAINT_KEY = 'global-transactions';

type GlobalLedgerLine = GlobalRecentTransaction & {
  deltaMinor: number;
};

function toLedgerLine(row: GlobalRecentTransaction): GlobalLedgerLine {
  return {
    ...row,
    deltaMinor: row.amountMinor,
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
  const [error, setError] = useState<string | null>(null);
  const [limit, setLimit] = useState(
    () => paintOnMount?.limit ?? RECENT_TXN_PAGE_SIZE,
  );
  const [hasMore, setHasMore] = useState(
    () => paintOnMount?.hasMore ?? false,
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

        const wrote = writeGlobalRecentPaintCache(
          userId,
          {
            rows: nextRows,
            limit,
            hasMore: nextHasMore,
            currencySymbol: nextCurrency,
            dateDisplayFormat: nextDate,
            amountDisplayFormat: nextAmount,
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

  const dayTotals = useMemo(() => totalsByIsoDate(lines), [lines]);

  const sections = useMemo(
    () => buildDaySections(lines, dayTotals, dateDisplayFormat),
    [lines, dayTotals, dateDisplayFormat],
  );

  return (
    <Screen edges={['top', 'left', 'right']}>
      <AppHeader
        title="Global Transactions"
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

      {loading && rows.length === 0 ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : error ? (
        <View style={styles.centered}>
          <Text style={styles.error}>{error}</Text>
          <AppPressable onPress={() => void load()}>
            <Text style={styles.retry}>Try again</Text>
          </AppPressable>
        </View>
      ) : (
        <LedgerDaySectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          bleedHorizontal
          currencySymbol={currencySymbol}
          amountDisplayFormat={amountDisplayFormat}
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
            <TransactionLedgerCard
              line={{
                type: item.type,
                remarks: item.remarks,
                categoryName: item.categoryName,
                subcategoryName: item.subcategoryName,
                categoryIcon: item.categoryIcon,
                subcategoryIcon: item.subcategoryIcon,
                payeeName: item.payeeName,
                paymentModeName: item.paymentModeName,
                cashbackPercentBp: item.cashbackPercentBp,
                // Global transfer: show full From → To in account pill, not counterparty.
                counterpartyAccountName: null,
                deltaMinor: item.deltaMinor,
                status: item.status,
              }}
              amountMinor={item.amountMinor}
              currencySymbol={currencySymbol}
              amountDisplayFormat={amountDisplayFormat}
              accountLabel={
                item.type === 'transfer'
                  ? (item.outflowAccountName ?? item.accountLabel)
                  : item.accountLabel
              }
              accountIcon={item.accountIcon}
              accountType={item.accountType}
              accountToLabel={
                item.type === 'transfer'
                  ? (item.inflowAccountName ?? null)
                  : null
              }
              accountToIcon={item.accountToIcon}
              accountToType={item.accountToType}
              showRunningBalance={false}
              onPress={() =>
                router.push(`/transactions/${item.id}` as Href)
              }
            />
          )}
        />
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
    fontSize: fontSize.body,
    color: colors.moneyNegative,
    textAlign: 'center',
    marginBottom: space[12],
  },
  retry: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.primaryBright,
  },
});
