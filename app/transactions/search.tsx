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
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';
import { Ionicons } from '@expo/vector-icons';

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
  type TransactionSearchCandidate,
  type TransactionSearchFilters,
} from '@/domain/transactions';
import {
  listAccounts,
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
import { EmptyState } from '@/ui/components/EmptyState';
import { buildDaySections } from '@/ui/components/ledgerDaySections';
import { LedgerDaySectionList, LedgerDaySectionListEmpty } from '@/ui/components/LedgerDaySectionList';
import { Screen } from '@/ui/components/Screen';
import { TransactionFilterSheet } from '@/ui/components/TransactionFilterSheet';
import { GlobalTransactionLedgerCard } from '@/ui/components/GlobalTransactionLedgerCard';
import { resolveAccountEmoji } from '@/ui/components/EmojiIcon';
import { resolveMasterEmoji } from '@/ui/emoji/masterEmoji';
import { publishTransactionLinkPick } from '@/ui/navigation/transactionLinkPick';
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
  layout,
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

function toCandidate(row: GlobalRecentTransaction): TransactionSearchCandidate {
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
  };
}

export default function TransactionSearchScreen() {
  const router = useRouter();
  const { userId } = useDataMode();
  const params = useLocalSearchParams<{
    mode?: string | string[];
    accountId?: string | string[];
    excludeId?: string | string[];
    /** Civil month from account month ledger — pre-select Time frame. */
    yearMonth?: string | string[];
  }>();

  const mode = paramOne(params.mode) === 'link' ? 'link' : 'browse';
  const preselectAccountId = paramOne(params.accountId);
  const preselectYearMonth = paramOne(params.yearMonth);
  const excludeId = paramOne(params.excludeId);

  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<TransactionSearchFilters>(() => {
    const base = emptyTransactionSearchFilters();
    let next = base;
    if (preselectAccountId) {
      next = { ...next, accountIds: [preselectAccountId] };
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
  const [error, setError] = useState<string | null>(null);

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

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      setError('Profile not ready.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const db = await openAppDatabase();
      const [
        profile,
        list,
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
          limit: POOL,
        }),
        listLinkParticipantIds(db, userId),
        listTransactionIdsWithAttachments(db, userId),
        listAccounts(db, userId),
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
      setPool(list);
      setLinkParticipants(linkIds);
      setAttachmentTxnIds(attachmentIds);
      setAccounts(
        accountRows.map((a) => ({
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
      setError(e instanceof Error ? e.message : 'Could not load search.');
    } finally {
      setLoading(false);
    }
  }, [userId, poolAccountId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const results = useMemo(() => {
    return pool.filter((row) => {
      if (excludeId && row.id === excludeId) return false;
      return matchesTransactionSearch(
        toCandidate(row),
        query,
        filters,
        linkParticipants,
        attachmentTxnIds,
      );
    });
  }, [pool, query, filters, linkParticipants, attachmentTxnIds, excludeId]);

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
          amountMinor: item.amountMinor,
          remarks: item.remarks,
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
            value={query}
            onChangeText={setQuery}
            placeholder="Notes or T-id"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
            autoFocus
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
                size={18}
                color={colors.textMuted}
              />
            </AppPressable>
          ) : null}
        </View>
        <View style={styles.filterBtnWrap}>
          <HeaderIconButton
            icon="options-outline"
            accessibilityLabel={
              filterBadge > 0
                ? `Filters, ${filterBadge} active`
                : 'Open filters'
            }
            onPress={() => setFilterOpen(true)}
          />
          {filterBadge > 0 ? (
            <View style={styles.badge} pointerEvents="none">
              <Text style={styles.badgeText}>
                {filterBadge > 9 ? '9+' : String(filterBadge)}
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      {mode === 'link' ? (
        <Text style={styles.modeHint}>
          Tap a transaction to link it. Notes & T-id search; filters optional.
        </Text>
      ) : null}

      {activeChips.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.activeChipRow}
          style={styles.activeChipScroll}
        >
          {activeChips.map((chip) => (
            <View key={chip.key} style={styles.activeChip}>
              {chip.emoji ? (
                <Text style={styles.activeChipEmoji}>{chip.emoji}</Text>
              ) : null}
              <Text style={styles.activeChipLabel} numberOfLines={1}>
                {chip.label}
              </Text>
              <AppPressable
                accessibilityRole="button"
                accessibilityLabel={`Remove ${chip.label}`}
                onPress={() => onRemoveChip(chip)}
                hitSlop={6}
                style={styles.activeChipRemove}
              >
                <Ionicons name="close" size={14} color={colors.textSoft} />
              </AppPressable>
            </View>
          ))}
        </ScrollView>
      ) : null}

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : error ? (
        <View style={styles.centered}>
          <Text style={styles.error}>{error}</Text>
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
                body={
                  query.trim() || filterBadge > 0
                    ? 'Try different notes, T-id, or clear filters.'
                    : 'Search matches remarks and transaction ids (words in any order). Use filters for the rest.'
                }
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
  filterBtnWrap: {
    position: 'relative',
    overflow: 'visible',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: colors.primaryBright,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.background,
  },
  badgeText: {
    fontFamily: fonts.bold,
    fontSize: 10,
    lineHeight: 12,
    color: colors.textPrimary,
  },
  modeHint: {
    // Screen already applies layout.screenHorizontalPadding.
    marginBottom: space[6],
    fontFamily: fonts.regular,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
  activeChipScroll: {
    flexGrow: 0,
    marginBottom: space[8],
  },
  activeChipRow: {
    gap: space[8],
    alignItems: 'center',
    paddingVertical: space[2],
  },
  activeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[6],
    // Explicit min height + equal pad — Android clips emoji+label when
    // padding alone fights includeFontPadding / emoji metrics.
    minHeight: 34,
    paddingVertical: space[6],
    paddingLeft: space[10],
    paddingRight: space[6],
    borderRadius: radii.pill,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryBright,
    maxWidth: 220,
  },
  activeChipEmoji: {
    fontSize: fontSize.sm,
    lineHeight: fontSize.sm + 4,
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : null),
  },
  activeChipLabel: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    lineHeight: fontSize.sm + 4,
    ...(Platform.OS === 'android'
      ? { includeFontPadding: false, textAlignVertical: 'center' as const }
      : null),
    color: colors.primaryBright,
    flexShrink: 1,
  },
  activeChipRemove: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: space[2],
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  error: {
    fontFamily: fonts.medium,
    fontSize: fontSize.body,
    color: colors.moneyNegative,
  },
  list: {
    paddingBottom: space[40],
    flexGrow: 1,
  },
});
