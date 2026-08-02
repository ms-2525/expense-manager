/**
 * Month detail + recent — same list chrome; native stack handles enter/exit.
 */

import { useRouter, type Href } from 'expo-router';
import { useCallback, useMemo, useRef, useState, type ReactElement } from 'react';
import {
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  StyleSheet,
  View,
} from 'react-native';

import { formatIsoForDisplay, type DateDisplayFormat } from '@/domain/dates';
import type {
  AmountDisplayFormat,
  LedgerPeriodTotals,
} from '@/domain/money';
import type { AccountLedger, AccountLedgerLine } from '@/storage/local';
import {
  AccountBalanceStack,
  AccountLedgerError,
  AccountLedgerLoading,
  AccountNameChip,
  useAccountLedgerHeaderActions,
} from '@/ui/accounts/accountLedgerChrome';
import { buildDaySections } from '@/ui/components/ledgerDaySections';
import { EmptyState } from '@/ui/components/EmptyState';
import { LedgerDaySectionList } from '@/ui/components/LedgerDaySectionList';
import { LedgerLoadNextButton } from '@/ui/components/LedgerLoadNextButton';
import { LedgerScrollToTop } from '@/ui/components/LedgerScrollToTop';
import { RECENT_TXN_PAGE_SIZE } from '@/ui/components/recentTxnPaging';
import { Screen } from '@/ui/components/Screen';
import { TransactionLedgerCard } from '@/ui/components/TransactionLedgerCard';
import { space } from '@/ui/theme/tokens';

const SCROLL_TOP_THRESHOLD = 120;

type AccountLedgerTxnListScreenProps = {
  loading: boolean;
  error: string | null;
  ledger: AccountLedger | null;
  accountId: string | undefined;
  linesNewest: AccountLedgerLine[];
  dayTotalsAll: Map<string, LedgerPeriodTotals>;
  dateDisplayFormat: DateDisplayFormat;
  amountDisplayFormat: AmountDisplayFormat;
  currencySymbol: string;
  headerBalance: { text: string; minor: number } | null;
  lastTxnDateLabel: string | null;
  /** When set, show Load next and date range (recent mode). */
  recentPaging?: boolean;
};

export function AccountLedgerTxnListScreen({
  loading,
  error,
  ledger,
  accountId,
  linesNewest,
  dayTotalsAll,
  dateDisplayFormat,
  amountDisplayFormat,
  currencySymbol,
  headerBalance,
  lastTxnDateLabel,
  recentPaging = false,
}: AccountLedgerTxnListScreenProps): ReactElement | null {
  const router = useRouter();
  useAccountLedgerHeaderActions(accountId ?? ledger?.account.id);

  const [recentLimit, setRecentLimit] = useState(RECENT_TXN_PAGE_SIZE);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const scrollRef = useRef<{
    scrollToOffset?: (opts: { offset: number; animated?: boolean }) => void;
  } | null>(null);

  const visibleLines = useMemo(() => {
    if (!recentPaging) return linesNewest;
    return linesNewest.slice(0, recentLimit);
  }, [linesNewest, recentPaging, recentLimit]);

  const recentHasMore =
    recentPaging && linesNewest.length > recentLimit;

  const dateRangeLabel = useMemo(() => {
    if (!recentPaging || visibleLines.length === 0) return null;
    const dates = visibleLines.map((l) => l.transactionDate);
    const min = dates.reduce((a, b) => (a < b ? a : b));
    const max = dates.reduce((a, b) => (a > b ? a : b));
    const a = formatIsoForDisplay(min, dateDisplayFormat, {
      withWeekday: false,
    });
    const b = formatIsoForDisplay(max, dateDisplayFormat, {
      withWeekday: false,
    });
    return min === max ? a : `${a} – ${b}`;
  }, [recentPaging, visibleLines, dateDisplayFormat]);

  const sections = useMemo(
    () => buildDaySections(visibleLines, dayTotalsAll, dateDisplayFormat),
    [visibleLines, dayTotalsAll, dateDisplayFormat],
  );

  const goAdd = useCallback(() => {
    const id = accountId ?? ledger?.account.id;
    if (!id) return;
    router.push(
      `/transactions/new?accountId=${encodeURIComponent(id)}` as Href,
    );
  }, [accountId, ledger?.account.id, router]);

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      setShowScrollTop(
        event.nativeEvent.contentOffset.y > SCROLL_TOP_THRESHOLD,
      );
    },
    [],
  );

  const scrollToTop = useCallback(() => {
    scrollRef.current?.scrollToOffset?.({ offset: 0, animated: true });
  }, []);

  if (loading && !ledger) return <AccountLedgerLoading />;
  if (error && !ledger) return <AccountLedgerError message={error} />;
  if (!ledger) return null;

  const listHeader = (
    <AccountNameChip dateRangeLabel={dateRangeLabel}>
      <AccountBalanceStack
        ledger={ledger}
        headerBalance={headerBalance}
        lastTxnDateLabel={lastTxnDateLabel}
      />
    </AccountNameChip>
  );

  return (
    <View style={styles.screenRoot}>
      <Screen
        edges={['left', 'right', 'bottom']}
        contentStyle={styles.screenFlex}
      >
        <LedgerDaySectionList
          ref={scrollRef as never}
          style={styles.listFlex}
          bleedHorizontal
          sections={sections}
          keyExtractor={(item) => item.id}
          onScroll={handleScroll}
          currencySymbol={currencySymbol}
          amountDisplayFormat={amountDisplayFormat}
          ListHeaderComponent={listHeader}
          contentContainerStyle={
            sections.length === 0 ? styles.emptyContainer : styles.listPadBleed
          }
          ListEmptyComponent={
            <EmptyState
              title="No transactions yet"
              body="Add income, expense, or a transfer to start this ledger."
              actionLabel="Add transaction"
              onAction={goAdd}
            />
          }
          ListFooterComponent={
            recentHasMore ? (
              <LedgerLoadNextButton
                onPress={() =>
                  setRecentLimit((n) => n + RECENT_TXN_PAGE_SIZE)
                }
              />
            ) : null
          }
          renderItem={({ item }) => (
            <TransactionLedgerCard
              line={item}
              amountMinor={item.deltaMinor}
              currencySymbol={currencySymbol}
              amountDisplayFormat={amountDisplayFormat}
              onPress={() =>
                router.push(`/transactions/${item.id}` as Href)
              }
            />
          )}
        />
      </Screen>
      <LedgerScrollToTop visible={showScrollTop} onPress={scrollToTop} />
    </View>
  );
}

const styles = StyleSheet.create({
  screenRoot: { flex: 1 },
  screenFlex: { flex: 1 },
  listFlex: { flex: 1 },
  listPadBleed: { paddingBottom: space[52] },
  emptyContainer: {
    flexGrow: 1,
    paddingBottom: space[52],
  },
});
