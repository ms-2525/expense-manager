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
  type DateDisplayFormat,
} from '@/domain/dates';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  totalsByIsoDate,
  type AmountDisplayFormat,
} from '@/domain/money';
import {
  countActiveFilterGroups,
  emptyTransactionSearchFilters,
  matchesTransactionSearch,
  type TransactionSearchCandidate,
  type TransactionSearchFilters,
} from '@/domain/transactions';
import {
  listAccounts,
  listAllSubcategories,
  listCategories,
  listGlobalRecentTransactions,
  listLinkParticipantIds,
  listPayees,
  listPaymentModes,
  openAppDatabase,
  type GlobalRecentTransaction,
} from '@/storage/local';
import { getUserProfile } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { EmptyState } from '@/ui/components/EmptyState';
import { buildDaySections } from '@/ui/components/ledgerDaySections';
import { LedgerDaySectionList } from '@/ui/components/LedgerDaySectionList';
import { Screen } from '@/ui/components/Screen';
import { TransactionFilterSheet } from '@/ui/components/TransactionFilterSheet';
import { TransactionLedgerCard } from '@/ui/components/TransactionLedgerCard';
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

const POOL = 400;

/** Same line shape as Global Transactions tab (day sections + ledger card). */
type GlobalLedgerLine = GlobalRecentTransaction & {
  deltaMinor: number;
};

function toLedgerLine(row: GlobalRecentTransaction): GlobalLedgerLine {
  return {
    ...row,
    deltaMinor: row.amountMinor,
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
  };
}

export default function TransactionSearchScreen() {
  const router = useRouter();
  const { userId } = useDataMode();
  const params = useLocalSearchParams<{
    mode?: string | string[];
    accountId?: string | string[];
    excludeId?: string | string[];
  }>();

  const mode = paramOne(params.mode) === 'link' ? 'link' : 'browse';
  const preselectAccountId = paramOne(params.accountId);
  const excludeId = paramOne(params.excludeId);

  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<TransactionSearchFilters>(() => {
    const base = emptyTransactionSearchFilters();
    if (preselectAccountId) {
      return { ...base, accountIds: [preselectAccountId] };
    }
    return base;
  });
  const [filterOpen, setFilterOpen] = useState(false);
  const [pool, setPool] = useState<GlobalRecentTransaction[]>([]);
  const [linkParticipants, setLinkParticipants] = useState<Set<string>>(
    () => new Set(),
  );
  const [accounts, setAccounts] = useState<FilterChipOption[]>([]);
  const [categories, setCategories] = useState<FilterChipOption[]>([]);
  const [subcategories, setSubcategories] = useState<
    (FilterChipOption & { categoryId: string })[]
  >([]);
  const [payees, setPayees] = useState<FilterChipOption[]>([]);
  const [paymentModes, setPaymentModes] = useState<FilterChipOption[]>([]);
  const [currencySymbol, setCurrencySymbol] = useState('₹');
  const [amountDisplayFormat, setAmountDisplayFormat] =
    useState<AmountDisplayFormat>(DEFAULT_AMOUNT_DISPLAY_FORMAT);
  const [dateDisplayFormat, setDateDisplayFormat] =
    useState<DateDisplayFormat>(DEFAULT_DATE_DISPLAY_FORMAT);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
        accountRows,
        categoryRows,
        subRows,
        payeeRows,
        modeRows,
      ] = await Promise.all([
        getUserProfile(db, userId),
        listGlobalRecentTransactions(db, userId, { limit: POOL }),
        listLinkParticipantIds(db, userId),
        listAccounts(db, userId),
        listCategories(db, userId, { allAccounts: true }),
        listAllSubcategories(db, userId, { allAccounts: true }),
        listPayees(db, userId, { allAccounts: true }),
        listPaymentModes(db, userId, { allAccounts: true }),
      ]);
      if (profile) {
        setCurrencySymbol(profile.currencySymbol);
        setAmountDisplayFormat(profile.amountDisplayFormat);
        setDateDisplayFormat(profile.dateDisplayFormat);
      }
      setPool(list);
      setLinkParticipants(linkIds);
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
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load search.');
    } finally {
      setLoading(false);
    }
  }, [userId]);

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
      );
    });
  }, [pool, query, filters, linkParticipants, excludeId]);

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
        <AppPressable
          accessibilityRole="button"
          accessibilityLabel="Close search"
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
        >
          <Ionicons name="close" size={22} color={colors.textPrimary} />
        </AppPressable>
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
        <AppPressable
          accessibilityRole="button"
          accessibilityLabel={
            filterBadge > 0
              ? `Filters, ${filterBadge} active`
              : 'Open filters'
          }
          onPress={() => setFilterOpen(true)}
          style={({ pressed }) => [
            styles.filterBtn,
            filterBadge > 0 && styles.filterBtnActive,
            pressed && styles.pressed,
          ]}
        >
          <Ionicons
            name="options-outline"
            size={20}
            color={
              filterBadge > 0 ? colors.primaryBright : colors.textPrimary
            }
          />
          {filterBadge > 0 ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>
                {filterBadge > 9 ? '9+' : String(filterBadge)}
              </Text>
            </View>
          ) : null}
        </AppPressable>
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
          contentContainerStyle={styles.activeChipRow}
          style={styles.activeChipScroll}
        >
          {activeChips.map((chip) => (
            <View key={chip.key} style={styles.activeChip}>
              <Text style={styles.activeChipLabel} numberOfLines={1}>
                {chip.label}
              </Text>
              <AppPressable
                accessibilityRole="button"
                accessibilityLabel={`Remove ${chip.label}`}
                onPress={() => onRemoveChip(chip)}
                hitSlop={6}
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
                  : 'Search matches remarks and transaction ids (fuzzy). Use filters for the rest.'
              }
            />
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
                // Global list: full From → To on account pill, not counterparty.
                counterpartyAccountName: null,
                deltaMinor: item.deltaMinor,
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
    paddingHorizontal: layout.screenHorizontalPadding,
    paddingTop: space[8],
    paddingBottom: space[8],
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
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
  filterBtn: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
  },
  filterBtnActive: {
    borderColor: colors.primaryBright,
    backgroundColor: colors.primarySoft,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.primaryBright,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    fontFamily: fonts.bold,
    fontSize: 9,
    color: '#ffffff',
  },
  modeHint: {
    marginHorizontal: layout.screenHorizontalPadding,
    marginBottom: space[6],
    fontFamily: fonts.regular,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
  activeChipScroll: {
    maxHeight: 44,
    marginBottom: space[6],
  },
  activeChipRow: {
    paddingHorizontal: layout.screenHorizontalPadding,
    gap: space[8],
    alignItems: 'center',
  },
  activeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[6],
    paddingVertical: space[6],
    paddingLeft: space[10],
    paddingRight: space[8],
    borderRadius: radii.pill,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryBright,
    maxWidth: 220,
  },
  activeChipLabel: {
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.primaryBright,
    flexShrink: 1,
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
  pressed: {
    opacity: 0.88,
  },
});
