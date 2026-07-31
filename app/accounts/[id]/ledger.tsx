/**
 * Per-account ledger: months hub → month detail, or Recent (100 + Load more).
 * Hub has “Show recent transactions”; drill-in lists have no mode toggle.
 * Running balances always full-history (B1). Day totals always full calendar day (D3).
 */

import { Ionicons } from '@expo/vector-icons';
import { format, parse } from 'date-fns';
import {
  useFocusEffect,
  useLocalSearchParams,
  useNavigation,
  useRouter,
  type Href,
} from 'expo-router';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  SectionList,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  formatIsoForDisplay,
  weekdayShortFromIso,
  type DateDisplayFormat,
  DEFAULT_DATE_DISPLAY_FORMAT,
} from '@/domain/dates';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  emptyLedgerPeriodTotals,
  formatMoneyMinor,
  summarizeLedgerLines,
  totalsByIsoDate,
  totalsByYearMonth,
  yearMonthFromIsoDate,
  type AmountDisplayFormat,
  type LedgerPeriodTotals,
  type MoneyColorRole,
} from '@/domain/money';
import {
  getAccountLedger,
  openAppDatabase,
  type AccountLedger,
  type AccountLedgerLine,
} from '@/storage/local';
import { getUserProfile } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { HeaderIconButton } from '@/ui/components/AppHeader';
import { Button } from '@/ui/components/Button';
import { EmptyState } from '@/ui/components/EmptyState';
import {
  EmojiIcon,
  resolveAccountEmoji,
} from '@/ui/components/EmojiIcon';
import { LedgerScrollToTop } from '@/ui/components/LedgerScrollToTop';
import { LedgerTypeTotalsRow } from '@/ui/components/LedgerTypeTotalsRow';
import { LedgerPeriodTotalsRow } from '@/ui/components/LedgerPeriodTotalsRow';
import { Screen } from '@/ui/components/Screen';
import { TransactionLedgerCard } from '@/ui/components/TransactionLedgerCard';
import {
  colors,
  fonts,
  fontSize,
  layout,
  radii,
  space,
} from '@/ui/theme/tokens';

const RECENT_PAGE_SIZE = 100;
const SCROLL_TOP_THRESHOLD = 120;

type BrowseMode = 'months' | 'recent';

type Section = {
  title: string;
  dateIso: string;
  totals: LedgerPeriodTotals;
  data: AccountLedgerLine[];
};

function moneyColor(role: MoneyColorRole): string {
  if (role === 'positive') return colors.moneyPositive;
  if (role === 'negative') return colors.moneyNegative;
  return colors.textPrimary;
}

function formatYearMonthLabel(yearMonth: string): string {
  try {
    const d = parse(`${yearMonth}-01`, 'yyyy-MM-dd', new Date(2000, 0, 1));
    return format(d, 'MMMM yyyy');
  } catch {
    return yearMonth;
  }
}

function reverseChronoLines(lines: AccountLedgerLine[]): AccountLedgerLine[] {
  return [...lines].reverse();
}

function buildDaySections(
  linesNewestFirst: AccountLedgerLine[],
  dayTotals: Map<string, LedgerPeriodTotals>,
  dateDisplayFormat: DateDisplayFormat,
): Section[] {
  const byDate = new Map<string, AccountLedgerLine[]>();
  for (const line of linesNewestFirst) {
    const list = byDate.get(line.transactionDate) ?? [];
    list.push(line);
    byDate.set(line.transactionDate, list);
  }
  const dates: string[] = [];
  for (const line of linesNewestFirst) {
    if (!dates.includes(line.transactionDate)) {
      dates.push(line.transactionDate);
    }
  }
  return dates.map((dateIso) => {
    const weekday = weekdayShortFromIso(dateIso);
    const dateLabel = formatIsoForDisplay(dateIso, dateDisplayFormat, {
      withWeekday: false,
    });
    return {
      title: `${weekday}, ${dateLabel}`,
      dateIso,
      totals: dayTotals.get(dateIso) ?? emptyLedgerPeriodTotals(),
      data: byDate.get(dateIso) ?? [],
    };
  });
}

export default function AccountLedgerScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { userId } = useDataMode();

  const [ledger, setLedger] = useState<AccountLedger | null>(null);
  const [currencySymbol, setCurrencySymbol] = useState('₹');
  const [dateDisplayFormat, setDateDisplayFormat] =
    useState<DateDisplayFormat>(DEFAULT_DATE_DISPLAY_FORMAT);
  const [amountDisplayFormat, setAmountDisplayFormat] =
    useState<AmountDisplayFormat>(DEFAULT_AMOUNT_DISPLAY_FORMAT);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [browseMode, setBrowseMode] = useState<BrowseMode>('months');
  const [selectedYearMonth, setSelectedYearMonth] = useState<string | null>(
    null,
  );
  const [recentLimit, setRecentLimit] = useState(RECENT_PAGE_SIZE);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const scrollRef = useRef<FlatList | SectionList>(null);

  const load = useCallback(async () => {
    if (!userId || !id) {
      setError('Missing account or profile.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const db = await openAppDatabase();
      const [result, profile] = await Promise.all([
        getAccountLedger(db, userId, id),
        getUserProfile(db, userId),
      ]);
      if (!result) {
        setError('Account not found.');
        setLedger(null);
      } else {
        setLedger(result);
        if (profile) {
          setCurrencySymbol(profile.currencySymbol);
          setDateDisplayFormat(profile.dateDisplayFormat);
          setAmountDisplayFormat(profile.amountDisplayFormat);
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load ledger.');
    } finally {
      setLoading(false);
    }
  }, [userId, id]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const backToMonths = useCallback(() => {
    setBrowseMode('months');
    setSelectedYearMonth(null);
    setShowScrollTop(false);
    scrollRef.current?.scrollToOffset?.({ offset: 0, animated: false });
  }, []);

  const openRecent = useCallback(() => {
    setBrowseMode('recent');
    setSelectedYearMonth(null);
    setRecentLimit(RECENT_PAGE_SIZE);
    setShowScrollTop(false);
    scrollRef.current?.scrollToOffset?.({ offset: 0, animated: false });
  }, []);

  useEffect(() => {
    const unsub = navigation.addListener('beforeRemove', (e) => {
      if (browseMode !== 'recent' && selectedYearMonth == null) return;
      e.preventDefault();
      backToMonths();
    });
    return unsub;
  }, [navigation, browseMode, selectedYearMonth, backToMonths]);

  const allLinesChrono = ledger?.lines ?? [];
  const allLinesNewest = useMemo(
    () => reverseChronoLines(allLinesChrono),
    [allLinesChrono],
  );

  const dayTotalsAll = useMemo(
    () =>
      totalsByIsoDate(
        allLinesChrono.map((l) => ({
          transactionDate: l.transactionDate,
          type: l.type,
          deltaMinor: l.deltaMinor,
        })),
      ),
    [allLinesChrono],
  );

  const monthSummaries = useMemo(() => {
    const byMonth = totalsByYearMonth(
      allLinesChrono.map((l) => ({
        transactionDate: l.transactionDate,
        type: l.type,
        deltaMinor: l.deltaMinor,
      })),
    );
    return [...byMonth.entries()]
      .map(([yearMonth, totals]) => ({ yearMonth, totals }))
      .sort((a, b) => (a.yearMonth < b.yearMonth ? 1 : -1));
  }, [allLinesChrono]);

  const monthLinesNewest = useMemo(() => {
    if (!selectedYearMonth) return [];
    return allLinesNewest.filter(
      (l) => yearMonthFromIsoDate(l.transactionDate) === selectedYearMonth,
    );
  }, [allLinesNewest, selectedYearMonth]);

  const recentLinesNewest = useMemo(
    () => allLinesNewest.slice(0, recentLimit),
    [allLinesNewest, recentLimit],
  );

  const visibleTxnLines = useMemo(() => {
    if (browseMode === 'recent') return recentLinesNewest;
    if (selectedYearMonth) return monthLinesNewest;
    return [];
  }, [browseMode, selectedYearMonth, recentLinesNewest, monthLinesNewest]);

  const visibleTypeTotals = useMemo(
    () =>
      summarizeLedgerLines(
        visibleTxnLines.map((l) => ({
          type: l.type,
          deltaMinor: l.deltaMinor,
        })),
      ),
    [visibleTxnLines],
  );

  const recentHasMore = allLinesNewest.length > recentLimit;

  const recentDateRangeLabel = useMemo(() => {
    if (recentLinesNewest.length === 0) return null;
    const dates = recentLinesNewest.map((l) => l.transactionDate);
    const min = dates.reduce((a, b) => (a < b ? a : b));
    const max = dates.reduce((a, b) => (a > b ? a : b));
    const a = formatIsoForDisplay(min, dateDisplayFormat, {
      withWeekday: false,
    });
    const b = formatIsoForDisplay(max, dateDisplayFormat, {
      withWeekday: false,
    });
    return min === max ? a : `${a} – ${b}`;
  }, [recentLinesNewest, dateDisplayFormat]);

  const sections: Section[] = useMemo(() => {
    if (browseMode === 'recent') {
      return buildDaySections(
        recentLinesNewest,
        dayTotalsAll,
        dateDisplayFormat,
      );
    }
    if (selectedYearMonth) {
      return buildDaySections(
        monthLinesNewest,
        dayTotalsAll,
        dateDisplayFormat,
      );
    }
    return [];
  }, [
    browseMode,
    selectedYearMonth,
    recentLinesNewest,
    monthLinesNewest,
    dayTotalsAll,
    dateDisplayFormat,
  ]);

  const headerBalance = useMemo(() => {
    if (!ledger) return null;
    return formatMoneyMinor(
      ledger.currentBalanceMinor,
      currencySymbol,
      amountDisplayFormat,
    );
  }, [ledger, currencySymbol, amountDisplayFormat]);

  const screenTitle = useMemo(() => {
    if (browseMode === 'recent') return 'Recent';
    if (selectedYearMonth) return formatYearMonthLabel(selectedYearMonth);
    return ledger?.account.name ?? 'Ledger';
  }, [browseMode, selectedYearMonth, ledger?.account.name]);

  /** When nav title already is the account name, don't repeat it in the body. */
  const showAccountNameInBody =
    browseMode === 'recent' || selectedYearMonth != null;

  const goAdd = useCallback(() => {
    if (!ledger) return;
    router.push(
      `/transactions/new?accountId=${encodeURIComponent(ledger.account.id)}` as Href,
    );
  }, [ledger, router]);

  useLayoutEffect(() => {
    const isMonthsHub = browseMode === 'months' && selectedYearMonth == null;
    const account = ledger?.account;
    navigation.setOptions({
      title: screenTitle,
      headerTitle:
        isMonthsHub && account
          ? () => (
              <View style={styles.navTitleRow}>
                <EmojiIcon
                  emoji={resolveAccountEmoji(account.icon, account.type)}
                  size="sm"
                />
                <Text style={styles.navTitleText} numberOfLines={1}>
                  {account.name}
                </Text>
              </View>
            )
          : screenTitle,
      headerRight: () => (
        <View style={styles.headerActions}>
          <HeaderIconButton
            icon="add-outline"
            accessibilityLabel="Add transaction"
            onPress={goAdd}
          />
          <HeaderIconButton
            icon="search-outline"
            accessibilityLabel="Search (coming soon)"
            onPress={() =>
              Alert.alert('Search', 'Search arrives in a future update.')
            }
          />
        </View>
      ),
    });
  }, [
    navigation,
    screenTitle,
    goAdd,
    browseMode,
    selectedYearMonth,
    ledger?.account,
  ]);

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const y = event.nativeEvent.contentOffset.y;
      setShowScrollTop(y > SCROLL_TOP_THRESHOLD);
    },
    [],
  );

  const scrollToTop = useCallback(() => {
    scrollRef.current?.scrollToOffset?.({ offset: 0, animated: true });
  }, []);

  if (loading && !ledger) {
    return (
      <Screen
        edges={['left', 'right', 'bottom']}
      >
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      </Screen>
    );
  }

  if (error && !ledger) {
    return (
      <Screen
        edges={['left', 'right', 'bottom']}
      >
        <View style={styles.center}>
          <Text style={styles.error}>{error}</Text>
        </View>
      </Screen>
    );
  }

  if (!ledger) return null;

  const showMonthList = browseMode === 'months' && !selectedYearMonth;
  const showTxnList =
    browseMode === 'recent' ||
    (browseMode === 'months' && selectedYearMonth != null);
  const hasTransactions = allLinesNewest.length > 0;

  const balanceBlock = (
    <View style={styles.balanceRow}>
      {headerBalance ? (
        <Text
          style={[
            styles.balance,
            !showAccountNameInBody && styles.balanceSolo,
            showTxnList &&
              visibleTxnLines.length > 0 &&
              styles.balanceWithTotals,
            { color: moneyColor(headerBalance.colorRole) },
          ]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
        >
          {headerBalance.text}
        </Text>
      ) : null}
      {showTxnList && visibleTxnLines.length > 0 ? (
        <LedgerTypeTotalsRow
          totals={visibleTypeTotals}
          currencySymbol={currencySymbol}
          amountDisplayFormat={amountDisplayFormat}
          density="compact"
        />
      ) : null}
    </View>
  );

  const monthListHeader = (
    <>
      <View style={styles.topBar}>
        <View style={styles.topText}>{balanceBlock}</View>
      </View>
      {hasTransactions ? (
        <>
          <Button
            label="Show recent transactions"
            variant="secondary"
            onPress={openRecent}
            style={styles.recentBtn}
          />
          <View style={styles.hubDivider} />
        </>
      ) : null}
    </>
  );

  const accountEmoji = resolveAccountEmoji(
    ledger.account.icon,
    ledger.account.type,
  );

  const txnListHeader = (
    <View style={[styles.topBar, styles.bleedHeaderInset]}>
      <View style={styles.topText}>
        {showAccountNameInBody ? (
          <View style={styles.accountNameRow}>
            <EmojiIcon emoji={accountEmoji} size="sm" />
            <Text
              style={styles.accountName}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
            >
              {ledger.account.name}
            </Text>
          </View>
        ) : null}
        {balanceBlock}
        {browseMode === 'recent' && recentDateRangeLabel ? (
          <Text style={styles.dateRange} numberOfLines={1}>
            {recentDateRangeLabel}
          </Text>
        ) : null}
      </View>
    </View>
  );

  return (
    <View style={styles.screenRoot}>
      <Screen
        edges={['left', 'right', 'bottom']}
        contentStyle={styles.screenFlex}
      >
        {showMonthList ? (
          <FlatList
            ref={scrollRef}
            style={styles.listFlex}
            data={monthSummaries}
            keyExtractor={(m) => m.yearMonth}
            onScroll={handleScroll}
            scrollEventThrottle={16}
            ListHeaderComponent={monthListHeader}
            contentContainerStyle={
              monthSummaries.length === 0
                ? styles.emptyContainer
                : styles.listPad
            }
            ListEmptyComponent={
              <EmptyState
                title="No transactions yet"
                body="Add income, expense, or a transfer to start this ledger."
                actionLabel="Add transaction"
                onAction={goAdd}
              />
            }
            renderItem={({ item: m }) => (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${formatYearMonthLabel(m.yearMonth)}, ${m.totals.netCount} transactions`}
                onPress={() => {
                  setSelectedYearMonth(m.yearMonth);
                  setShowScrollTop(false);
                  scrollRef.current?.scrollToOffset?.({
                    offset: 0,
                    animated: false,
                  });
                }}
                style={({ pressed }) => pressed && styles.pressed}
              >
                <View style={styles.monthCard}>
                  <View style={styles.monthTitleRow}>
                    <Text style={styles.monthTitle} numberOfLines={1}>
                      {formatYearMonthLabel(m.yearMonth)}
                    </Text>
                    <Ionicons
                      name="chevron-forward"
                      size={18}
                      color={colors.textMuted}
                    />
                  </View>
                  <LedgerPeriodTotalsRow
                    totals={m.totals}
                    currencySymbol={currencySymbol}
                    amountDisplayFormat={amountDisplayFormat}
                    density="compact"
                  />
                </View>
              </Pressable>
            )}
          />
        ) : null}

        {showTxnList ? (
          <SectionList
            ref={scrollRef}
            style={[styles.listFlex, styles.listBleed]}
            sections={sections}
            keyExtractor={(item) => item.id}
            stickySectionHeadersEnabled={false}
            onScroll={handleScroll}
            scrollEventThrottle={16}
            ListHeaderComponent={txnListHeader}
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
              browseMode === 'recent' && recentHasMore ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setRecentLimit((n) => n + RECENT_PAGE_SIZE)}
                  style={({ pressed }) => [
                    styles.loadMore,
                    pressed && styles.addBtnPressed,
                  ]}
                >
                  <Text style={styles.loadMoreLabel}>Load more</Text>
                </Pressable>
              ) : null
            }
            renderSectionHeader={({ section }) => (
              <View style={styles.dayHeader}>
                <View style={styles.dayPill}>
                  <Text style={styles.dayTitle} numberOfLines={1}>
                    {section.title}
                  </Text>
                </View>
                <LedgerPeriodTotalsRow
                  totals={section.totals}
                  currencySymbol={currencySymbol}
                  amountDisplayFormat={amountDisplayFormat}
                  density="inline"
                />
              </View>
            )}
            renderItem={({ item }) => (
              <TransactionLedgerCard
                line={item}
                amountMinor={item.deltaMinor}
                currencySymbol={currencySymbol}
                amountDisplayFormat={amountDisplayFormat}
                onPress={() =>
                  router.push(`/transactions/${item.id}/edit` as Href)
                }
              />
            )}
          />
        ) : null}
      </Screen>

      <LedgerScrollToTop visible={showScrollTop} onPress={scrollToTop} />
    </View>
  );
}

const styles = StyleSheet.create({
  screenRoot: {
    flex: 1,
  },
  screenFlex: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space[24],
  },
  error: {
    fontFamily: fonts.medium,
    fontSize: fontSize.base,
    color: colors.moneyNegative,
    textAlign: 'center',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
  },
  navTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    maxWidth: 220,
    marginLeft: space[4],
  },
  navTitleText: {
    flexShrink: 1,
    fontFamily: fonts.semibold,
    fontSize: fontSize.xl,
    color: colors.textPrimary,
  },
  pressed: {
    opacity: 0.88,
  },
  topBar: {
    paddingTop: space[6],
    paddingBottom: space[8],
  },
  topText: {
    minWidth: 0,
    alignItems: 'center',
  },
  accountNameRow: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[8],
    marginBottom: space[6],
    paddingHorizontal: space[8],
  },
  accountName: {
    flexShrink: 1,
    minWidth: 0,
    fontFamily: fonts.semibold,
    fontSize: fontSize['2xl'],
    color: colors.textPrimary,
    textAlign: 'center',
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: space[12],
    minWidth: 0,
    alignSelf: 'stretch',
  },
  balance: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xl,
    flexShrink: 0,
  },
  balanceWithTotals: {
    flex: 1,
    minWidth: 0,
  },
  balanceSolo: {
    fontSize: fontSize['2xl'],
  },
  dateRange: {
    alignSelf: 'stretch',
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    marginTop: space[4],
    textAlign: 'center',
  },
  addBtnPressed: {
    opacity: 0.8,
  },
  recentBtn: {
    alignSelf: 'stretch',
    width: '100%',
    marginBottom: space[12],
  },
  hubDivider: {
    alignSelf: 'stretch',
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.strokeStrong,
    marginBottom: space[12],
  },
  listFlex: {
    flex: 1,
  },
  listBleed: {
    marginHorizontal: -layout.screenHorizontalPadding,
  },
  /** Re-apply screen inset inside the bled SectionList (balance / account chrome). */
  bleedHeaderInset: {
    paddingHorizontal: layout.screenHorizontalPadding,
  },
  listPad: {
    paddingBottom: space[52],
  },
  listPadBleed: {
    paddingBottom: space[52],
  },
  emptyContainer: {
    flexGrow: 1,
    paddingBottom: space[52],
  },
  monthCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.stroke,
    paddingVertical: space[10],
    paddingHorizontal: space[10],
    marginBottom: space[6],
    gap: space[8],
  },
  monthTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[8],
  },
  monthTitle: {
    flex: 1,
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.textPrimary,
  },
  dayHeader: {
    backgroundColor: colors.background,
    paddingTop: space[8],
    paddingBottom: space[4],
    paddingHorizontal: layout.screenHorizontalPadding,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.stroke,
  },
  dayPill: {
    flexShrink: 0,
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    paddingHorizontal: space[8],
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: colors.stroke,
    maxWidth: '42%',
  },
  dayTitle: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
    color: colors.textSoft,
  },
  loadMore: {
    marginTop: space[6],
    marginBottom: space[12],
    alignItems: 'center',
    paddingVertical: space[10],
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  loadMoreLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.primaryBright,
  },
});
