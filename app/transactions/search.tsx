/**
 * Shared transaction search + filters (ticket 08a).
 * Hosts: Home, Transactions tab, account ledger (account pre-selected), form link picker.
 */

import {
  useFocusEffect,
  useLocalSearchParams,
  useRouter,
  type Href,
} from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  InteractionManager,
  Keyboard,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';
import { Ionicons } from '@expo/vector-icons';

import { partitionAccountsByArchived } from '@/domain/accounts';
import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  inclusiveRangeForYearMonth,
  type DateDisplayFormat,
} from '@/domain/dates';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  globalListDayDeltaMinor,
  totalsByIsoDate,
  type AmountDisplayFormat,
} from '@/domain/money';
import {
  formatTagLabel,
} from '@/domain/tags';
import {
  countActiveFilterGroups,
  emptyTransactionSearchFilters,
  matchesTransactionSearch,
  searchPoolAccountId,
  transactionPrimaryAmountMinor,
  type TransactionSearchCandidate,
  type TransactionSearchFilters,
} from '@/domain/transactions';
import {
  listAccountsIncludingArchived,
  listAllSubcategories,
  listCategories,
  listLinkParticipantIds,
  listPayees,
  listPaymentModes,
  listTags,
  listTransactionIdsWithAttachments,
  listTransactionsForSearch,
  openAppDatabase,
  TRANSACTION_SEARCH_POOL_LIMIT,
  type GlobalRecentTransaction,
} from '@/storage/local';
import { getUserProfile } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { HeaderIconButton } from '@/ui/components/AppHeader';
import { headerIconBadgeText } from '@/ui/components/headerIconBadge';
import { EmptyState } from '@/ui/components/EmptyState';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { buildDaySections } from '@/ui/components/ledgerDaySections';
import { LedgerDaySectionList, LedgerDaySectionListEmpty } from '@/ui/components/LedgerDaySectionList';
import { LedgerLoadNextButton } from '@/ui/components/LedgerLoadNextButton';
import { Screen } from '@/ui/components/Screen';
import { TransactionFilterSheet } from '@/ui/components/TransactionFilterSheet';
import { TransactionSearchActiveChipStrip } from '@/ui/components/TransactionSearchActiveChipStrip';
import { GlobalTransactionLedgerCard } from '@/ui/components/GlobalTransactionLedgerCard';
import { resolveAccountEmoji } from '@/ui/components/EmojiIcon';
import { resolveMasterEmoji } from '@/ui/emoji/masterEmoji';
import { publishTransactionLinkPick } from '@/ui/navigation/transactionLinkPick';
import { parseSearchRouteAccountIds } from '@/ui/navigation/transactionSearchRoute';
import {
  searchPoolCapBannerText,
  searchPoolEmptyBody,
} from '@/ui/presentation/searchPoolCap';
import {
  buildActiveFilterChips,
  removeActiveFilterChip,
  type ActiveFilterChip,
  type FilterChipOption,
} from '@/ui/presentation/transactionSearchLabels';
import { formatTransactionLinkLabel } from '@/ui/presentation/transactionLinkLabels';
import {
  colors,
  fonts,
  fontSize,
  iconSize,
  radii,
  space,
} from '@/ui/theme/tokens';

const POOL = TRANSACTION_SEARCH_POOL_LIMIT;

/** Same line shape as Global Transactions tab (day sections + ledger card). */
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

function paramOne(
  value: string | string[] | undefined,
): string | undefined {
  if (value == null) return undefined;
  return Array.isArray(value) ? value[0] : value;
}

function toCandidate(
  row: GlobalRecentTransaction,
  archivedAccountIds: ReadonlySet<string>,
): TransactionSearchCandidate {
  const outflowArchived =
    row.outflowAccountId != null && archivedAccountIds.has(row.outflowAccountId);
  const inflowArchived =
    row.inflowAccountId != null && archivedAccountIds.has(row.inflowAccountId);
  return {
    id: row.id,
    displayId: row.displayId,
    transactionDate: row.transactionDate,
    type: row.type,
    remarks: row.remarks,
    amountMinor: row.amountMinor,
    outflowAccountId: row.outflowAccountId,
    inflowAccountId: row.inflowAccountId,
    categoryId: row.categoryId,
    subcategoryId: row.subcategoryId,
    payeeId: row.payeeId,
    paymentModeId: row.paymentModeId,
    linkedTransactionId: row.linkedTransactionId,
    isReconciled: row.isReconciled,
    status: row.status,
    tagIds: row.tagIds,
    categoryIsInvestment: row.categoryIsInvestment,
    touchesArchivedAccount: outflowArchived || inflowArchived,
  };
}

export default function TransactionSearchScreen() {
  const router = useRouter();
  const { userId } = useDataMode();
  const params = useLocalSearchParams<{
    mode?: string | string[];
    accountId?: string | string[];
    /** Comma-separated multi-account doorway (transfer link picker). */
    accountIds?: string | string[];
    excludeId?: string | string[];
    /** Civil month from account month ledger — pre-select Time frame. */
    yearMonth?: string | string[];
  }>();

  const mode = paramOne(params.mode) === 'link' ? 'link' : 'browse';
  const preselectAccountIds = parseSearchRouteAccountIds(
    params.accountId,
    params.accountIds,
  );
  const preselectYearMonth = paramOne(params.yearMonth);
  const excludeId = paramOne(params.excludeId);

  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<TransactionSearchFilters>(() => {
    const base = emptyTransactionSearchFilters();
    let next = base;
    if (preselectAccountIds.length > 0) {
      next = { ...next, accountIds: preselectAccountIds };
    }
    if (preselectYearMonth) {
      const range = inclusiveRangeForYearMonth(preselectYearMonth);
      if (range) {
        next = {
          ...next,
          startDateIso: range.startIso,
          endDateIso: range.endIso,
        };
      }
    }
    return next;
  });
  const [filterOpen, setFilterOpen] = useState(false);
  const [pool, setPool] = useState<GlobalRecentTransaction[]>([]);
  const [linkParticipants, setLinkParticipants] = useState<Set<string>>(
    () => new Set(),
  );
  const [attachmentTxnIds, setAttachmentTxnIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [accounts, setAccounts] = useState<FilterChipOption[]>([]);
  const [archivedAccountIds, setArchivedAccountIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [categories, setCategories] = useState<FilterChipOption[]>([]);
  const [subcategories, setSubcategories] = useState<
    (FilterChipOption & { categoryId: string })[]
  >([]);
  const [payees, setPayees] = useState<FilterChipOption[]>([]);
  const [paymentModes, setPaymentModes] = useState<FilterChipOption[]>([]);
  const [tags, setTags] = useState<FilterChipOption[]>([]);
  const [currencySymbol, setCurrencySymbol] = useState('₹');
  const [amountDisplayFormat, setAmountDisplayFormat] =
    useState<AmountDisplayFormat>(DEFAULT_AMOUNT_DISPLAY_FORMAT);
  const [dateDisplayFormat, setDateDisplayFormat] =
    useState<DateDisplayFormat>(DEFAULT_DATE_DISPLAY_FORMAT);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [moreError, setMoreError] = useState<string | null>(null);
  const [poolHasMore, setPoolHasMore] = useState(false);
  const searchInputRef = useRef<TextInput>(null);
  const windowSizeRef = useRef(POOL);
  const loadingMoreRef = useRef(false);
  const poolHasMoreRef = useRef(false);

  // Focus after the stack enter settles so the form under this route does not
  // race keyboard measure ("Error measuring text field") on Android.
  useEffect(() => {
    const task = InteractionManager.runAfterInteractions(() => {
      searchInputRef.current?.focus();
    });
    return () => task.cancel();
  }, []);

  /**
   * Pool scope follows the account filter (not the doorway URL alone).
   * Clearing the account chip reloads the global pool so other filters
   * (e.g. Source = SMS) can match transactions on other accounts.
   */
  const poolAccountId = searchPoolAccountId(filters.accountIds);

  const accountById = useMemo(
    () => new Map(accounts.map((a) => [a.id, a])),
    [accounts],
  );
  const categoryById = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories],
  );
  const subcategoryById = useMemo(
    () => new Map(subcategories.map((s) => [s.id, s])),
    [subcategories],
  );
  const payeeById = useMemo(
    () => new Map(payees.map((p) => [p.id, p])),
    [payees],
  );
  const modeById = useMemo(
    () => new Map(paymentModes.map((m) => [m.id, m])),
    [paymentModes],
  );
  const tagById = useMemo(
    () => new Map(tags.map((t) => [t.id, t])),
    [tags],
  );

  const load = useCallback(async (mode: 'full' | 'more' = 'full') => {
    if (!userId) {
      setLoading(false);
      setError('Profile not ready.');
      return;
    }
    if (mode === 'more') {
      if (loadingMoreRef.current || !poolHasMoreRef.current) return;
      loadingMoreRef.current = true;
      setLoadingMore(true);
      setMoreError(null);
      windowSizeRef.current += POOL;
    } else {
      setLoading(true);
      setError(null);
      setMoreError(null);
    }
    try {
      const db = await openAppDatabase();
      const [
        profile,
        page,
        linkIds,
        attachmentIds,
        accountRows,
        categoryRows,
        subRows,
        payeeRows,
        modeRows,
        tagRows,
      ] = await Promise.all([
        getUserProfile(db, userId),
        listTransactionsForSearch(db, userId, {
          accountId: poolAccountId,
          limit: poolAccountId ? undefined : windowSizeRef.current,
        }),
        listLinkParticipantIds(db, userId),
        listTransactionIdsWithAttachments(db, userId),
        listAccountsIncludingArchived(db, userId),
        listCategories(db, userId, { allAccounts: true }),
        listAllSubcategories(db, userId, { allAccounts: true }),
        listPayees(db, userId, { allAccounts: true }),
        listPaymentModes(db, userId, { allAccounts: true }),
        listTags(db, userId, { allAccounts: true }),
      ]);
      if (profile) {
        setCurrencySymbol(profile.currencySymbol);
        setAmountDisplayFormat(profile.amountDisplayFormat);
        setDateDisplayFormat(profile.dateDisplayFormat);
      }
      setPool(page.rows);
      poolHasMoreRef.current = Boolean(page.hasMore);
      setPoolHasMore(poolHasMoreRef.current);
      setLinkParticipants(linkIds);
      setAttachmentTxnIds(attachmentIds);
      const { active, archived } = partitionAccountsByArchived(accountRows);
      setArchivedAccountIds(new Set(archived.map((a) => a.id)));
      setAccounts(
        active.map((a) => ({
          id: a.id,
          label: a.name,
          emoji: resolveAccountEmoji(a.icon, a.type),
        })),
      );
      setCategories(
        categoryRows.map((c) => ({
          id: c.id,
          label: c.name,
          emoji: resolveMasterEmoji(c.icon),
        })),
      );
      setSubcategories(
        subRows.map((s) => ({
          id: s.id,
          label: s.name,
          emoji: resolveMasterEmoji(s.icon),
          categoryId: s.categoryId,
        })),
      );
      setPayees(
        payeeRows.map((p) => ({
          id: p.id,
          label: p.name,
          emoji: resolveMasterEmoji(p.icon),
        })),
      );
      setPaymentModes(
        modeRows.map((m) => ({
          id: m.id,
          label: m.name,
          emoji: resolveMasterEmoji(m.icon),
        })),
      );
      setTags(
        tagRows.map((t) => ({
          id: t.id,
          label: formatTagLabel(t.name),
        })),
      );
    } catch (e) {
      const message =
        e instanceof Error ? e.message : 'Could not load search.';
      if (mode === 'more') {
        windowSizeRef.current = Math.max(
          POOL,
          windowSizeRef.current - POOL,
        );
        setMoreError(message);
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
      setLoadingMore(false);
      loadingMoreRef.current = false;
    }
  }, [userId, poolAccountId]);

  useEffect(() => {
    windowSizeRef.current = POOL;
    poolHasMoreRef.current = false;
  }, [poolAccountId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const results = useMemo(() => {
    return pool.filter((row) => {
      if (excludeId && row.id === excludeId) return false;
      return matchesTransactionSearch(
        toCandidate(row, archivedAccountIds),
        query,
        filters,
        linkParticipants,
        attachmentTxnIds,
      );
    });
  }, [
    pool,
    query,
    filters,
    linkParticipants,
    attachmentTxnIds,
    excludeId,
    archivedAccountIds,
  ]);

  // Same day-section chrome as Global Transactions (`app/(tabs)/transactions.tsx`).
  const lines = useMemo(() => results.map(toLedgerLine), [results]);
  const dayTotals = useMemo(() => totalsByIsoDate(lines), [lines]);
  const sections = useMemo(
    () => buildDaySections(lines, dayTotals, dateDisplayFormat),
    [lines, dayTotals, dateDisplayFormat],
  );

  const activeChips = useMemo(
    () =>
      buildActiveFilterChips(filters, {
        accountById,
        categoryById,
        subcategoryById,
        payeeById,
        modeById,
        tagById,
        currencySymbol,
        amountDisplayFormat,
        dateDisplayFormat,
      }),
    [
      filters,
      accountById,
      categoryById,
      subcategoryById,
      payeeById,
      modeById,
      tagById,
      currencySymbol,
      amountDisplayFormat,
      dateDisplayFormat,
    ],
  );

  const filterBadge = countActiveFilterGroups(filters);

  function onRemoveChip(chip: ActiveFilterChip) {
    setFilters((prev) => removeActiveFilterChip(prev, chip));
  }

  function onSelectRow(item: GlobalRecentTransaction) {
    if (mode === 'link') {
      const label = formatTransactionLinkLabel(
        {
          displayId: item.displayId,
          transactionDate: item.transactionDate,
          amountMinor: transactionPrimaryAmountMinor(item),
          remarks: item.remarks,
          type: item.type,
        },
        currencySymbol,
        amountDisplayFormat,
        dateDisplayFormat,
      );
      publishTransactionLinkPick({ id: item.id, label });
      router.back();
      return;
    }
    router.push(`/transactions/${item.id}` as Href);
  }

  return (
    <Screen edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.header}>
        <HeaderIconButton
          icon="chevron-back"
          accessibilityLabel="Go back"
          onPress={() => router.back()}
        />
        <View style={styles.searchWell}>
          <Ionicons name="search" size={18} color={colors.textMuted} />
          <TextInput
            ref={searchInputRef}
            value={query}
            onChangeText={setQuery}
            placeholder="Notes or T-id"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
            autoCorrect={false}
            autoCapitalize="none"
            returnKeyType="search"
          />
          {query ? (
            <AppPressable
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              onPress={() => setQuery('')}
            >
              <Ionicons
                name="close-circle"
                size={iconSize.close}
                color={colors.textMuted}
              />
            </AppPressable>
          ) : null}
        </View>
        <HeaderIconButton
          icon="options-outline"
          accessibilityLabel={
            filterBadge > 0
              ? `Filters, ${filterBadge} active`
              : 'Open filters'
          }
          onPress={() => {
            searchInputRef.current?.blur();
            Keyboard.dismiss();
            setFilterOpen(true);
          }}
          badge={filterBadge > 0 ? headerIconBadgeText(filterBadge, 9) : null}
        />
      </View>

      {mode === 'link' ? (
        <Text style={styles.modeHint}>
          Tap a transaction to link it. Notes & T-id search; filters optional.
        </Text>
      ) : null}

      {activeChips.length > 0 ? (
        <TransactionSearchActiveChipStrip
          chips={activeChips}
          onRemove={onRemoveChip}
        />
      ) : null}

      {!loading && !error && !poolAccountId && poolHasMore ? (
        <Text style={styles.modeHint}>
          {searchPoolCapBannerText(pool.length)}
        </Text>
      ) : null}

      {loading ? (
        <View style={styles.centered}>
          <LoadingSpinner />
        </View>
      ) : error ? (
        <View style={styles.errorWrap}>
          <LoadErrorState
            title="Could not load search"
            body={error}
            onRetry={() => void load()}
          />
        </View>
      ) : (
        <LedgerDaySectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          bleedHorizontal
          currencySymbol={currencySymbol}
          amountDisplayFormat={amountDisplayFormat}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <LedgerDaySectionListEmpty>
              <EmptyState
                icon="search-outline"
                title={
                  query.trim() || filterBadge > 0
                    ? 'No matches'
                    : 'Search transactions'
                }
                body={searchPoolEmptyBody({
                  hasQueryOrFilters: Boolean(query.trim() || filterBadge > 0),
                  poolHasMore,
                })}
              />
            </LedgerDaySectionListEmpty>
          }
          ListFooterComponent={
            !poolAccountId && (poolHasMore || moreError) ? (
              <View>
                {moreError ? (
                  <Text style={styles.moreError}>{moreError}</Text>
                ) : null}
                <LedgerLoadNextButton
                  pageSize={POOL}
                  onPress={() => void load('more')}
                />
              </View>
            ) : loadingMore ? (
              <View style={styles.moreBusy}>
                <ActivityIndicator color={colors.primary} />
              </View>
            ) : null
          }
          renderItem={({ item }) => (
            <GlobalTransactionLedgerCard
              item={item}
              currencySymbol={currencySymbol}
              amountDisplayFormat={amountDisplayFormat}
              onPress={() => onSelectRow(item)}
            />
          )}
        />
      )}

      <TransactionFilterSheet
        visible={filterOpen}
        onDismiss={() => setFilterOpen(false)}
        applied={filters}
        onApply={setFilters}
        accounts={accounts}
        categories={categories}
        subcategories={subcategories}
        payees={payees}
        paymentModes={paymentModes}
        tags={tags}
        dateDisplayFormat={dateDisplayFormat}
        amountDisplayFormat={amountDisplayFormat}
        currencySymbol={currencySymbol}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    // Screen already applies layout.screenHorizontalPadding.
    paddingTop: space[8],
    paddingBottom: space[8],
  },
  searchWell: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    minHeight: 44,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    paddingHorizontal: space[12],
  },
  input: {
    flex: 1,
    minWidth: 0,
    fontFamily: fonts.medium,
    fontSize: fontSize.body,
    color: colors.textPrimary,
    paddingVertical: space[8],
  },
  modeHint: {
    // Screen already applies layout.screenHorizontalPadding.
    marginBottom: space[6],
    fontFamily: fonts.regular,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorWrap: {
    flex: 1,
    justifyContent: 'center',
    width: '100%',
  },
  moreError: {
    marginHorizontal: space[12],
    marginTop: space[12],
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
    textAlign: 'center',
  },
  moreBusy: {
    paddingVertical: space[16],
    alignItems: 'center',
  },
  list: {
    paddingBottom: space[40],
    flexGrow: 1,
  },
});
