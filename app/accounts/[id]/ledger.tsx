/**
 * Per-account months hub.
 * Month + Recent open as separate root-stack screens (native `default` push —
 * same animation as Home → this hub).
 */

import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import {
  formatFinancialYearLabel,
  fyStartYearFromYearMonth,
  listFyStartYearsFromYearMonths,
} from '@/domain/dates';

import {
  listAccountIdsWithNotes,
  openAppDatabase,
} from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import {
  AccountBalanceStack,
  AccountLedgerError,
  AccountLedgerLoading,
  formatYearMonthLabel,
  useAccountLedgerHeaderActions,
} from '@/ui/accounts/accountLedgerChrome';
import { useAccountLedgerData } from '@/ui/accounts/useAccountLedgerData';
import { DashedFieldButton } from '@/ui/components/DashedFieldButton';
import { EmptyState } from '@/ui/components/EmptyState';
import { LedgerPeriodTotalsRow } from '@/ui/components/LedgerPeriodTotalsRow';
import { ReconciledCheckBadge } from '@/ui/components/ReconciledCheckBadge';
import { Screen } from '@/ui/components/Screen';
import {
  SCROLL_TO_TOP_CLEARANCE,
  SCROLL_TO_TOP_THRESHOLD,
  ScrollToTopButton,
} from '@/ui/components/ScrollToTopButton';
import { stockBalanceAmountDisplay } from '@/ui/presentation';
import {
  accountPathSegment,
  type StackPathSegment,
} from '@/ui/navigation/StackPathTitle';
import { useStackPathTitle } from '@/ui/navigation/useStackPathTitle';
import {
  colors,
  fonts,
  fontSize,
  iconSize,
  layout,
  radii,
  space,
} from '@/ui/theme/tokens';

export default function AccountLedgerMonthsHubScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { userId } = useDataMode();
  const data = useAccountLedgerData(id);
  const [accountIdsWithNotes, setAccountIdsWithNotes] = useState<Set<string>>(
    () => new Set(),
  );

  const [selectedFyStartYear, setSelectedFyStartYear] = useState<number | null>(
    null,
  );
  const [showScrollTop, setShowScrollTop] = useState(false);
  const scrollRef = useRef<{
    scrollToOffset?: (opts: { offset: number; animated?: boolean }) => void;
  } | null>(null);

  useAccountLedgerHeaderActions(id ?? data.ledger?.account.id, {
    allowAddTransaction: data.ledger?.account.isArchived !== true,
  });

  useFocusEffect(
    useCallback(() => {
      if (!userId) return;
      void (async () => {
        const db = await openAppDatabase();
        const ids = await listAccountIdsWithNotes(db, userId);
        setAccountIdsWithNotes(ids);
      })();
    }, [userId]),
  );

  const fyStartYears = useMemo(
    () =>
      listFyStartYearsFromYearMonths(
        data.monthSummaries.map((m) => m.yearMonth),
        data.fyStartMonth,
      ),
    [data.monthSummaries, data.fyStartMonth],
  );

  useEffect(() => {
    if (fyStartYears.length === 0) {
      setSelectedFyStartYear(null);
      return;
    }
    setSelectedFyStartYear((prev) =>
      prev != null && fyStartYears.includes(prev) ? prev : fyStartYears[0]!,
    );
  }, [fyStartYears]);

  const monthsInSelectedFy = useMemo(() => {
    if (selectedFyStartYear == null) return data.monthSummaries;
    return data.monthSummaries.filter(
      (m) =>
        fyStartYearFromYearMonth(m.yearMonth, data.fyStartMonth) ===
        selectedFyStartYear,
    );
  }, [data.monthSummaries, selectedFyStartYear, data.fyStartMonth]);

  const fyIndex =
    selectedFyStartYear == null
      ? -1
      : fyStartYears.indexOf(selectedFyStartYear);
  const canPrevFy = fyIndex >= 0 && fyIndex < fyStartYears.length - 1;
  const canNextFy = fyIndex > 0;
  const fyLabel =
    selectedFyStartYear != null
      ? formatFinancialYearLabel(selectedFyStartYear, data.fyStartMonth)
      : null;

  const stepFy = useCallback(
    (direction: -1 | 1) => {
      if (fyIndex < 0) return;
      const nextIndex = fyIndex - direction;
      const nextYear = fyStartYears[nextIndex];
      if (nextYear == null) return;
      setSelectedFyStartYear(nextYear);
      setShowScrollTop(false);
      scrollRef.current?.scrollToOffset?.({ offset: 0, animated: false });
    },
    [fyIndex, fyStartYears],
  );

  const pathSegments = useMemo((): StackPathSegment[] => {
    const accountSeg = data.ledger?.account
      ? accountPathSegment(data.ledger.account)
      : null;
    return accountSeg ? [accountSeg] : [{ label: 'Ledger' }];
  }, [data.ledger?.account]);

  useStackPathTitle(pathSegments);

  const allowAdd = data.ledger?.account.isArchived !== true;

  const goAdd = useCallback(() => {
    if (!data.ledger || data.ledger.account.isArchived) return;
    router.push(
      `/transactions/new?accountId=${encodeURIComponent(data.ledger.account.id)}` as Href,
    );
  }, [data.ledger, router]);

  const openRecent = useCallback(() => {
    if (!id) return;
    router.push(`/accounts/${id}/recent` as Href);
  }, [id, router]);

  const openBankCheck = useCallback(() => {
    if (!id) return;
    router.push(`/accounts/${id}/bank-check` as Href);
  }, [id, router]);

  const openNotes = useCallback(() => {
    if (!id) return;
    router.push(`/accounts/${id}/notes` as Href);
  }, [id, router]);

  const openMonth = useCallback(
    (yearMonth: string) => {
      if (!id) return;
      router.push(`/accounts/${id}/month/${yearMonth}` as Href);
    },
    [id, router],
  );

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      setShowScrollTop(
        event.nativeEvent.contentOffset.y > SCROLL_TO_TOP_THRESHOLD,
      );
    },
    [],
  );

  const scrollToTop = useCallback(() => {
    scrollRef.current?.scrollToOffset?.({ offset: 0, animated: true });
  }, []);

  if (data.loading && !data.ledger) return <AccountLedgerLoading />;
  if (data.error && !data.ledger) {
    return (
      <AccountLedgerError message={data.error} onRetry={data.reload} />
    );
  }
  if (!data.ledger) return null;

  const hasTransactions = data.allLinesNewest.length > 0;
  const { ledger, currencySymbol, amountDisplayFormat } = data;

  const accountBalanceStack = (
    <AccountBalanceStack
      ledger={ledger}
      headerBalance={data.headerBalance}
      lastTxnDateLabel={data.lastTxnDateLabel}
      lastTxnReconciled={data.lastTxnReconciled}
      hasNotes={accountIdsWithNotes.has(ledger.account.id)}
      onNotesPress={openNotes}
      currencySymbol={currencySymbol}
      amountDisplayFormat={amountDisplayFormat}
      dateDisplayFormat={data.dateDisplayFormat}
    />
  );

  const monthListHeader = (
    <>
      <View style={styles.topBar}>
        <View style={styles.topText}>{accountBalanceStack}</View>
      </View>
      {hasTransactions ? (
        <>
          <View style={styles.hubControls}>
            {fyLabel ? (
              <View style={styles.fyBar}>
                {canPrevFy ? (
                  <AppPressable
                    accessibilityRole="button"
                    accessibilityLabel="Previous financial year"
                    hitSlop={4}
                    onPress={() => stepFy(-1)}
                    style={({ pressed }) => [
                      styles.fyStep,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Ionicons
                      name="chevron-back"
                      size={iconSize.header}
                      color={colors.textPrimary}
                    />
                  </AppPressable>
                ) : (
                  <View style={styles.fyStep} pointerEvents="none" />
                )}
                <Text
                  style={styles.fyLabel}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}
                >
                  {fyLabel}
                </Text>
                {canNextFy ? (
                  <AppPressable
                    accessibilityRole="button"
                    accessibilityLabel="Next financial year"
                    hitSlop={4}
                    onPress={() => stepFy(1)}
                    style={({ pressed }) => [
                      styles.fyStep,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Ionicons
                      name="chevron-forward"
                      size={iconSize.header}
                      color={colors.textPrimary}
                    />
                  </AppPressable>
                ) : (
                  <View style={styles.fyStep} pointerEvents="none" />
                )}
              </View>
            ) : null}
            <DashedFieldButton
              label="Recent Transactions"
              onPress={openRecent}
            />
          </View>
          <View style={styles.hubDivider} />
        </>
      ) : null}
    </>
  );

  return (
    <Screen
      edges={['left', 'right', 'bottom']}
      contentStyle={styles.screenFlex}
    >
      <View style={styles.listFlex}>
        <FlatList
          ref={scrollRef as RefObject<FlatList>}
          style={styles.listFlex}
          data={monthsInSelectedFy}
          keyExtractor={(m) => m.yearMonth}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}
          overScrollMode="never"
          ListHeaderComponent={monthListHeader}
          contentContainerStyle={
            data.monthSummaries.length === 0
              ? styles.emptyContainer
              : showScrollTop
                ? [styles.listPad, styles.listPadScrollTop]
                : styles.listPad
          }
          ListEmptyComponent={
            <EmptyState
              title="No transactions yet"
              body={
                allowAdd
                  ? 'Add income, expense, or a transfer to start this ledger.'
                  : 'This account is archived. History stays here; unarchive it to add again.'
              }
              actionLabel={allowAdd ? 'Add transaction' : undefined}
              onAction={allowAdd ? goAdd : undefined}
            />
          }
          renderItem={({ item: m }) => {
            const closing = stockBalanceAmountDisplay(
              m.closingBalanceMinor,
              currencySymbol,
              amountDisplayFormat,
            );
            return (
              <AppPressable
                accessibilityRole="button"
                accessibilityLabel={`${formatYearMonthLabel(m.yearMonth)}${m.lastTxnReconciled ? ', last transaction reconciled' : ''}, balance ${closing.text}, ${m.totals.netCount} transactions`}
                onPress={() => openMonth(m.yearMonth)}
                style={({ pressed }) => pressed && styles.pressed}
              >
                <View style={styles.monthCard}>
                  <View style={styles.monthCardBody}>
                    <View style={styles.monthLeft}>
                      <View style={styles.monthTitleRow}>
                        <Text style={styles.monthTitle} numberOfLines={2}>
                          {formatYearMonthLabel(m.yearMonth)}
                        </Text>
                        {m.lastTxnReconciled ? (
                          <ReconciledCheckBadge size={fontSize.title} />
                        ) : null}
                      </View>
                      <Text
                        style={[
                          styles.monthClosingBalance,
                          {
                            color: closing.color,
                          },
                        ]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.7}
                      >
                        {closing.text}
                      </Text>
                    </View>
                    <View style={styles.monthRight}>
                      <LedgerPeriodTotalsRow
                        totals={m.totals}
                        currencySymbol={currencySymbol}
                        amountDisplayFormat={amountDisplayFormat}
                        density="stack"
                      />
                      <Ionicons
                        name="chevron-forward"
                        size={iconSize.chevron}
                        color={colors.textMuted}
                        style={styles.monthChevron}
                      />
                    </View>
                  </View>
                </View>
              </AppPressable>
            );
          }}
          ListFooterComponent={
            <View style={styles.bankCheckFooter}>
              <DashedFieldButton
                label="Bank check"
                onPress={openBankCheck}
              />
            </View>
          }
        />
        <ScrollToTopButton visible={showScrollTop} onPress={scrollToTop} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screenFlex: { flex: 1 },
  listFlex: { flex: 1 },
  pressed: { opacity: 0.88 },
  topBar: {
    paddingTop: space[6],
    paddingBottom: space[8],
  },
  topText: {
    alignSelf: 'stretch',
    width: '100%',
    minWidth: 0,
    alignItems: 'center',
  },
  hubControls: {
    alignSelf: 'stretch',
    gap: space[8],
    marginBottom: space[12],
  },
  fyBar: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[4],
    paddingVertical: space[4],
    paddingHorizontal: space[2],
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
  },
  fyStep: {
    width: space[36],
    height: space[36],
    alignItems: 'center',
    justifyContent: 'center',
  },
  fyLabel: {
    flex: 1,
    minWidth: 0,
    textAlign: 'center',
    fontFamily: fonts.semibold,
    fontSize: fontSize.title,
    color: colors.textPrimary,
  },
  hubDivider: {
    alignSelf: 'stretch',
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.strokeStrong,
    marginBottom: space[12],
  },
  bankCheckFooter: {
    marginTop: space[8],
  },
  listPad: { paddingBottom: layout.screenBottomPadding },
  listPadScrollTop: { paddingBottom: SCROLL_TO_TOP_CLEARANCE },
  emptyContainer: {
    flexGrow: 1,
    paddingBottom: layout.screenBottomPadding,
  },
  monthCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.stroke,
    paddingVertical: space[10],
    paddingHorizontal: space[10],
    marginBottom: space[6],
  },
  monthCardBody: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[10],
    minWidth: 0,
  },
  monthLeft: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
    gap: space[4],
    paddingRight: space[4],
  },
  monthRight: {
    flex: 1.15,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
  },
  monthTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[6],
    minWidth: 0,
  },
  monthTitle: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.title,
    color: colors.textPrimary,
    flexShrink: 1,
  },
  monthClosingBalance: {
    fontFamily: fonts.bold,
    fontSize: fontSize.lg,
  },
  monthChevron: { flexShrink: 0 },
});
