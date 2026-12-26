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

import {
  formatIsoRangeForDisplay,
  type DateDisplayFormat,
} from '@/domain/dates';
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
import {
  buildDaySections,
  buildGroupedDaySections,
  type LedgerDayLineGroup,
} from '@/ui/components/ledgerDaySections';
import { EmptyState } from '@/ui/components/EmptyState';
import {
  LedgerDaySectionList,
  LedgerDaySectionListEmpty,
} from '@/ui/components/LedgerDaySectionList';
import { LedgerLoadNextButton } from '@/ui/components/LedgerLoadNextButton';
import { RECENT_TXN_PAGE_SIZE } from '@/ui/components/recentTxnPaging';
import { Screen } from '@/ui/components/Screen';
import {
  SCROLL_TO_TOP_CLEARANCE,
  SCROLL_TO_TOP_THRESHOLD,
  ScrollToTopButton,
} from '@/ui/components/ScrollToTopButton';
import { TransactionLedgerCard } from '@/ui/components/TransactionLedgerCard';
import { useRestoreTxnListScroll } from '@/ui/analysis/useRestoreTxnListScroll';
import { layout } from '@/ui/theme/tokens';

export type LedgerLineGroup = LedgerDayLineGroup<AccountLedgerLine>;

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
  /** Newest line in this list’s scope is reconciled. */
  lastTxnReconciled?: boolean;
  /** When set, show Load next and date range (recent mode). */
  recentPaging?: boolean;
  /**
   * When false, empty state has no Add action (read-only surfaces e.g. Cards).
   * Default true — Account ledger month / recent.
   */
  allowAddTransaction?: boolean;
  emptyTitle?: string;
  emptyBody?: string;
  /**
   * Account name + balance stack above the list.
   * Default true for account ledger; statement drill-down hides it.
   */
  showListHeader?: boolean;
  /**
   * When true, keep the loading chrome while `loading` even if a cached ledger
   * exists. Statement needs cycle + ledger before filtering — avoids empty flash.
   * Account ledger keeps default false (instant paint from cache).
   */
  waitForLoad?: boolean;
  /**
   * Outer groups (e.g. statement Cycle charges / Paid). When set, lines are
   * taken from each group (not `linesNewest`); day sections sit under each title.
   */
  lineGroups?: LedgerLineGroup[];
  /** Sticky-note entry on the account-name row (right end). */
  hasNotes?: boolean;
  onNotesPress?: () => void;
  /**
   * Civil month (`YYYY-MM`) when this list is a month ledger — search pre-selects
   * that month in Time frame (with the account).
   */
  searchYearMonth?: string;
  /**
   * CC statement: replace Search with Cashback rates for this card + cycle.
   */
  cashbackRatesInsteadOfSearch?: boolean;
  cashbackRatesHref?: Href | null;
  onRetry: () => void;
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
  lastTxnReconciled = false,
  recentPaging = false,
  allowAddTransaction = true,
  emptyTitle = 'No transactions yet',
  emptyBody = 'Add income, expense, or a transfer to start this ledger.',
  showListHeader = true,
  waitForLoad = false,
  lineGroups,
  hasNotes = false,
  onNotesPress,
  searchYearMonth,
  cashbackRatesInsteadOfSearch = false,
  cashbackRatesHref = null,
  onRetry,
}: AccountLedgerTxnListScreenProps): ReactElement | null {
  const router = useRouter();
  // Cards doorway lives on the months hub only — not month / recent lists.
  useAccountLedgerHeaderActions(accountId ?? ledger?.account.id, {
    allowAddTransaction,
    yearMonth: searchYearMonth,
    cashbackRatesInsteadOfSearch,
    cashbackRatesHref,
  });

  const [recentLimit, setRecentLimit] = useState(RECENT_TXN_PAGE_SIZE);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const scrollRef = useRef<{
    scrollToOffset?: (opts: { offset: number; animated?: boolean }) => void;
  } | null>(null);
  const txnListScroll = useRestoreTxnListScroll();

  const flatFromGroups = useMemo(() => {
    if (!lineGroups) return null;
    return lineGroups.flatMap((g) => g.lines);
  }, [lineGroups]);

  const sourceLines = flatFromGroups ?? linesNewest;

  const visibleLines = useMemo(() => {
    if (!recentPaging) return sourceLines;
    return sourceLines.slice(0, recentLimit);
  }, [sourceLines, recentPaging, recentLimit]);

  const recentHasMore =
    recentPaging && sourceLines.length > recentLimit;

  const dateRangeLabel = useMemo(() => {
    if (!recentPaging || visibleLines.length === 0) return null;
    const dates = visibleLines.map((l) => l.transactionDate);
    const min = dates.reduce((a, b) => (a < b ? a : b));
    const max = dates.reduce((a, b) => (a > b ? a : b));
    return formatIsoRangeForDisplay(min, max, dateDisplayFormat);
  }, [recentPaging, visibleLines, dateDisplayFormat]);

  const sections = useMemo(() => {
    if (lineGroups) {
      return buildGroupedDaySections(
        lineGroups,
        dayTotalsAll,
        dateDisplayFormat,
      );
    }
    return buildDaySections(visibleLines, dayTotalsAll, dateDisplayFormat);
  }, [lineGroups, visibleLines, dayTotalsAll, dateDisplayFormat]);

  const goAdd = useCallback(() => {
    const id = accountId ?? ledger?.account.id;
    if (!id) return;
    router.push(
      `/transactions/new?accountId=${encodeURIComponent(id)}` as Href,
    );
  }, [accountId, ledger?.account.id, router]);

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      txnListScroll.handleScroll(event);
      setShowScrollTop(
        event.nativeEvent.contentOffset.y > SCROLL_TO_TOP_THRESHOLD,
      );
    },
    [txnListScroll.handleScroll],
  );

  const scrollToTop = useCallback(() => {
    scrollRef.current?.scrollToOffset?.({ offset: 0, animated: true });
  }, []);

  if (loading && (waitForLoad || !ledger)) return <AccountLedgerLoading />;
  if (error && !ledger) {
    return <AccountLedgerError message={error} onRetry={onRetry} />;
  }
  if (!ledger) return null;

  const listHeader = showListHeader ? (
    <AccountNameChip dateRangeLabel={dateRangeLabel}>
      <AccountBalanceStack
        ledger={ledger}
        headerBalance={headerBalance}
        lastTxnDateLabel={lastTxnDateLabel}
        lastTxnReconciled={lastTxnReconciled}
        hasNotes={hasNotes}
        onNotesPress={onNotesPress}
        currencySymbol={currencySymbol}
        amountDisplayFormat={amountDisplayFormat}
        dateDisplayFormat={dateDisplayFormat}
      />
    </AccountNameChip>
  ) : null;

  return (
    <Screen
      edges={['left', 'right', 'bottom']}
      contentStyle={styles.screenFlex}
    >
      <View style={styles.listFlex}>
        <LedgerDaySectionList
          ref={scrollRef as never}
          style={styles.listFlex}
          bleedHorizontal
          sections={sections}
          keyExtractor={(item) => item.id}
          onScroll={handleScroll}
          onContentSizeChange={(_width, height) => {
            txnListScroll.tryRestore((y) => {
              scrollRef.current?.scrollToOffset?.({
                offset: y,
                animated: false,
              });
            }, height);
          }}
          currencySymbol={currencySymbol}
          amountDisplayFormat={amountDisplayFormat}
          ListHeaderComponent={listHeader}
          contentContainerStyle={
            sections.length === 0
              ? styles.emptyContainer
              : showScrollTop
                ? [styles.listPadBleed, styles.listPadScrollTop]
                : styles.listPadBleed
          }
          ListEmptyComponent={
            <LedgerDaySectionListEmpty>
              <EmptyState
                title={emptyTitle}
                body={emptyBody}
                actionLabel={allowAddTransaction ? 'Add transaction' : undefined}
                onAction={allowAddTransaction ? goAdd : undefined}
              />
            </LedgerDaySectionListEmpty>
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
              onPress={() => {
                txnListScroll.captureBeforePush();
                router.push(`/transactions/${item.id}` as Href);
              }}
            />
          )}
        />
        <ScrollToTopButton visible={showScrollTop} onPress={scrollToTop} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screenFlex: { flex: 1 },
  listFlex: { flex: 1 },
  listPadBleed: { paddingBottom: layout.screenBottomPadding },
  listPadScrollTop: { paddingBottom: SCROLL_TO_TOP_CLEARANCE },
  emptyContainer: {
    flexGrow: 1,
    paddingBottom: layout.screenBottomPadding,
  },
});
