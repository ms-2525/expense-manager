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
  summarizeGlobalListTotals,
  summarizeLedgerLines,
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
  searchLoadAccountId,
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
import { LedgerPeriodTotalsRow } from '@/ui/components/LedgerPeriodTotalsRow';
import { Screen } from '@/ui/components/Screen';
import { TransactionFilterSheet } from '@/ui/components/TransactionFilterSheet';
import { TransactionSearchActiveChipStrip } from '@/ui/components/TransactionSearchActiveChipStrip';
import { GlobalTransactionLedgerCard } from '@/ui/components/GlobalTransactionLedgerCard';
import { resolveAccountEmoji } from '@/ui/components/EmojiIcon';
import { resolveMasterEmoji } from '@/ui/emoji/masterEmoji';
import { useSoftRefreshLoading } from '@/ui/hooks/useSoftRefreshLoading';
import { useEnterTransitionReady } from '@/ui/navigation/useEnterTransitionReady';
import { publishTransactionLinkPick } from '@/ui/navigation/transactionLinkPick';
import { parseSearchRouteAccountIds } from '@/ui/navigation/transactionSearchRoute';
import {
  searchEmptyBody,
  searchResultCountLabel,
  searchResultTotalsVisible,
} from '@/ui/presentation/searchEmptyCopy';
import {
  buildActiveFilterChips,
  categorySearchFlowGroup,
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

/** Same line shape as Global Transactions tab (day sections + ledger card). */
type GlobalLedgerLine = GlobalRecentTransaction & {
  deltaMinor: number;
};

function toLedgerLine(
  row: GlobalRecentTransaction,
  scopedAccountId?: string,
): GlobalLedgerLine {
  return {
    ...row,
    // One-account doorway: ledger sign (transfers move Net). Else wallet-neutral.
    deltaMinor: scopedAccountId
      ? row.amountMinor
      : globalListDayDeltaMinor(row.type, row.amountMinor),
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
    cashbackPercentBp: row.cashbackPercentBp,
  };
}

export default function TransactionSearchScreen() {
  const router = useRouter();
  const { userId } = useDataMode();
  const enterReady = useEnterTransitionReady();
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
  const { loading, setLoading, beginSoftLoad, markSoftPainted } =
    useSoftRefreshLoading(true);
  const [error, setError] = useState<string | null>(null);
  const searchInputRef = useRef<TextInput>(null);

  // After the native sheet enter — same gate as Add transaction. Focusing
  // during fade_from_bottom opens the IME mid-slide and chops the animation.
  useEffect(() => {
    if (!enterReady || filterOpen) return;
    searchInputRef.current?.focus();
  }, [enterReady, filterOpen]);

  /**
   * Load scope follows the account filter (not the doorway URL alone).
   * Clearing the account chip reloads the full ledger so other filters
   * (e.g. Source = SMS) can match transactions on other accounts.
   */
  const loadAccountId = searchLoadAccountId(filters.accountIds);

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
  const subcategoryParentById = useMemo(() => {
    const m = new Map<string, string>();
    for (const s of subcategories) m.set(s.id, s.categoryId);
    return m;
  }, [subcategories]);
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

  const searchLoadKey = loadAccountId ?? 'all';

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      setError('Profile not ready.');
      return;
    }
    beginSoftLoad(searchLoadKey);
    setError(null);
    try {
      const db = await openAppDatabase();
      const [
        profile,
        searchRows,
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
          accountId: loadAccountId,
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
      setPool(searchRows);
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
          flowGroup: categorySearchFlowGroup(c.kind, c.isInvestment),
        })),
      );
      const categoryFlowById = new Map(
        categoryRows.map((c) => [
          c.id,
          categorySearchFlowGroup(c.kind, c.isInvestment),
        ]),
      );
      setSubcategories(
        subRows.map((s) => ({
          id: s.id,
          label: s.name,
          emoji: resolveMasterEmoji(s.icon),
          categoryId: s.categoryId,
          flowGroup: categoryFlowById.get(s.categoryId) ?? 'expense',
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
      markSoftPainted(searchLoadKey);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load search.');
    } finally {
      setLoading(false);
    }
  }, [userId, loadAccountId, searchLoadKey, beginSoftLoad, markSoftPainted, setLoading]);

  useFocusEffect(
    useCallback(() => {
      if (!enterReady) return;
      void load();
    }, [enterReady, load]),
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
        subcategoryParentById,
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
    subcategoryParentById,
  ]);

  const resultTotals = useMemo(
    () =>
      loadAccountId
        ? summarizeLedgerLines(
            results.map((row) => ({
              type: row.type,
              deltaMinor: row.amountMinor,
              categoryIsInvestment: row.categoryIsInvestment,
            })),
          )
        : summarizeGlobalListTotals(results),
    [results, loadAccountId],
  );

  // Same day-section chrome as Global Transactions (`app/(tabs)/transactions.tsx`).
  const lines = useMemo(
    () => results.map((row) => toLedgerLine(row, loadAccountId)),
    [results, loadAccountId],
  );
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
  const hasQueryOrFilters = Boolean(query.trim() || filterBadge > 0);
  const resultCountLabel = searchResultCountLabel({
    matchCount: results.length,
    hasQueryOrFilters,
    amountDisplayFormat,
  });
  const showResultCount = enterReady && !loading && !error;
  const showResultTotals =
    showResultCount && searchResultTotalsVisible(results.length);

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
          <Ionicons name="search" size={iconSize.chevron} color={colors.textMuted} />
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

      {showResultCount ? (
        <Text
          style={styles.resultCount}
          accessibilityRole="text"
          accessibilityLabel={resultCountLabel}
        >
          {resultCountLabel}
        </Text>
      ) : null}

      {showResultTotals ? (
        <LedgerPeriodTotalsRow
          totals={resultTotals}
          currencySymbol={currencySymbol}
          amountDisplayFormat={amountDisplayFormat}
          density="scroll"
        />
      ) : null}

      {activeChips.length > 0 ? (
        <TransactionSearchActiveChipStrip
          chips={activeChips}
          onRemove={onRemoveChip}
        />
      ) : null}

      {!enterReady ? (
        <View style={styles.centered} />
      ) : loading ? (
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
        <View style={styles.resultsWrap}>
          <LedgerDaySectionList
            sections={sections}
            keyExtractor={(item) => item.id}
            bleedHorizontal
            currencySymbol={currencySymbol}
            amountDisplayFormat={amountDisplayFormat}
            style={styles.listFlex}
            contentContainerStyle={styles.list}
            ListEmptyComponent={
              <LedgerDaySectionListEmpty>
                <EmptyState
                  icon="search-outline"
                  title={hasQueryOrFilters ? 'No matches' : 'Search transactions'}
                  body={searchEmptyBody({ hasQueryOrFilters })}
                />
              </LedgerDaySectionListEmpty>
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
        </View>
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
  resultsWrap: {
    flex: 1,
  },
  resultCount: {
    marginBottom: space[6],
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    textAlign: 'center',
  },
  listFlex: {
    flex: 1,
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
  list: {
    paddingBottom: space[40],
    flexGrow: 1,
  },
});
