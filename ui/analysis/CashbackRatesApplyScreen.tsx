/**
 * Search-style bulk apply cashback %, opened from the price-tag ring.
 * Chrome: Search well / funnel / chips / day list. Extra: ticks, that
 * account’s % chips, Apply + WarningDialog.
 */

import {
  useFocusEffect,
  useLocalSearchParams,
  useRouter,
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
import { ARCHIVED_ACCOUNT_VIEW_ONLY_HINT } from '@/ui/accounts/archiveCopy';
import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  type DateDisplayFormat,
} from '@/domain/dates';
import { filterMastersForScope } from '@/domain/masters';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  formatPercentLabel,
  globalListDayDeltaMinor,
  totalsByIsoDate,
  type AmountDisplayFormat,
} from '@/domain/money';
import { formatTagLabel } from '@/domain/tags';
import {
  cashbackApplyAcceptsType,
  cashbackApplyBlockReason,
  cashbackApplyTouchesArchived,
  countActiveFilterGroups,
  countCashbackOverwrites,
  filterCashbackApplyLiveRows,
  matchesTransactionSearch,
  pruneSelectedIds,
  searchLoadAccountId,
  seedCashbackApplyFilters,
  snapCashbackPercentBp,
  type TransactionSearchCandidate,
  type TransactionSearchFilters,
} from '@/domain/transactions';
import {
  getMasterScopeMap,
  listAccountsIncludingArchived,
  listAllSubcategories,
  listCashbackRates,
  listCategories,
  listLinkParticipantIds,
  listPayees,
  listPaymentModes,
  listTags,
  listTransactionIdsWithAttachments,
  listTransactionsForSearch,
  openAppDatabase,
  updateTransactionsCashbackPercentBp,
  type CashbackRate,
  type GlobalRecentTransaction,
} from '@/storage/local';
import { getUserProfile } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { CASHBACK_APPLY_ICON } from '@/ui/analysis/cashbackPageIcons';
import {
  parseCashbackRatesApplyParams,
} from '@/ui/analysis/cashbackRatesApplyHref';
import {
  cashbackApplyConfirmCopy,
  cashbackApplyDockHint,
  cashbackApplySaveLabel,
  cashbackApplySelectedCountLabel,
} from '@/ui/analysis/cashbackApplyConfirmCopy';
import { HeaderIconButton } from '@/ui/components/AppHeader';
import { headerIconBadgeText } from '@/ui/components/headerIconBadge';
import { EmptyState } from '@/ui/components/EmptyState';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { MotionView } from '@/ui/motion';
import { SheetEnterShell } from '@/ui/navigation/SheetEnterShell';
import { buildDaySections } from '@/ui/components/ledgerDaySections';
import {
  LedgerDaySectionList,
  LedgerDaySectionListEmpty,
} from '@/ui/components/LedgerDaySectionList';
import { Screen } from '@/ui/components/Screen';
import { TransactionFilterSheet } from '@/ui/components/TransactionFilterSheet';
import { TransactionSearchActiveChipStrip } from '@/ui/components/TransactionSearchActiveChipStrip';
import { GlobalTransactionLedgerCard } from '@/ui/components/GlobalTransactionLedgerCard';
import { resolveAccountEmoji } from '@/ui/components/EmojiIcon';
import { resolveMasterEmoji } from '@/ui/emoji/masterEmoji';
import { FilterChipStrip } from '@/ui/components/FilterChipStrip';
import { FormFooter } from '@/ui/components/formFooterStyles';
import { WarningDialog } from '@/ui/components/WarningDialog';
import { useSoftRefreshLoading } from '@/ui/hooks/useSoftRefreshLoading';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { useEnterTransitionReady } from '@/ui/navigation/useEnterTransitionReady';
import {
  searchEmptyBody,
  searchResultCountLabel,
} from '@/ui/presentation/searchEmptyCopy';
import {
  buildActiveFilterChips,
  categorySearchFlowGroup,
  removeActiveFilterChip,
  type ActiveFilterChip,
  type FilterChipOption,
} from '@/ui/presentation/transactionSearchLabels';
import {
  colors,
  fonts,
  fontSize,
  iconSize,
  radii,
  space,
} from '@/ui/theme/tokens';

type ApplyLedgerLine = GlobalRecentTransaction & { deltaMinor: number };

function toLedgerLine(row: GlobalRecentTransaction): ApplyLedgerLine {
  return {
    ...row,
    deltaMinor: globalListDayDeltaMinor(row.type, row.amountMinor),
  };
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

export function CashbackRatesApplyScreen() {
  const router = useRouter();
  const { userId } = useDataMode();
  const enterReady = useEnterTransitionReady();
  const raw = useLocalSearchParams<Record<string, string | string[]>>();
  const params = useMemo(() => parseCashbackRatesApplyParams(raw), [raw]);
  const { showError, noticeDialog } = useNoticeDialog();

  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<TransactionSearchFilters>(() =>
    params.startIso && params.endIso
      ? seedCashbackApplyFilters({
          startIso: params.startIso,
          endIso: params.endIso,
          accountId: params.accountId,
          hideArchivedAccounts: params.hideArchived,
        })
      : seedCashbackApplyFilters({
          startIso: '1970-01-01',
          endIso: '1970-01-01',
        }),
  );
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
  const [cashbackRates, setCashbackRates] = useState<CashbackRate[]>([]);
  const [accountWise, setAccountWise] = useState(false);
  const [currencySymbol, setCurrencySymbol] = useState('₹');
  const [amountDisplayFormat, setAmountDisplayFormat] =
    useState<AmountDisplayFormat>(DEFAULT_AMOUNT_DISPLAY_FORMAT);
  const [dateDisplayFormat, setDateDisplayFormat] =
    useState<DateDisplayFormat>(DEFAULT_DATE_DISPLAY_FORMAT);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [percentBp, setPercentBp] = useState<number | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const { loading, setLoading, beginSoftLoad, markSoftPainted } =
    useSoftRefreshLoading(true);
  const [error, setError] = useState<string | null>(null);
  const searchInputRef = useRef<TextInput>(null);

  const loadAccountId = searchLoadAccountId(filters.accountIds);
  const searchLoadKey = loadAccountId ?? 'all';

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

  const scopedRates = useMemo(() => {
    const owner = accountWise ? (filters.accountIds[0] ?? null) : null;
    return filterMastersForScope(
      cashbackRates,
      accountWise ? 'account_wise' : 'global',
      owner,
    );
  }, [accountWise, cashbackRates, filters.accountIds]);

  const rateOptions = useMemo(
    () =>
      scopedRates.map((r) => ({
        percentBp: r.percentBp,
        label: formatPercentLabel(r.percentBp),
      })),
    [scopedRates],
  );

  useEffect(() => {
    setPercentBp((bp) => snapCashbackPercentBp(bp, scopedRates));
  }, [scopedRates]);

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
        rateRows,
        scopes,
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
        listCashbackRates(db, userId, { allAccounts: true }),
        getMasterScopeMap(db, userId),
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
      setCashbackRates(rateRows);
      setAccountWise(scopes.cashback_rate === 'account_wise');
      markSoftPainted(searchLoadKey);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load search.');
    } finally {
      setLoading(false);
    }
  }, [
    userId,
    loadAccountId,
    searchLoadKey,
    beginSoftLoad,
    markSoftPainted,
    setLoading,
  ]);

  useFocusEffect(
    useCallback(() => {
      if (!enterReady) return;
      void load();
    }, [enterReady, load]),
  );

  const results = useMemo(() => {
    return pool.filter((row) => {
      if (!cashbackApplyAcceptsType(row.type)) return false;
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
    archivedAccountIds,
    subcategoryParentById,
  ]);

  const liveResults = useMemo(
    () => filterCashbackApplyLiveRows(results, archivedAccountIds),
    [results, archivedAccountIds],
  );

  useEffect(() => {
    const ids = liveResults.map((r) => r.id);
    setSelectedIds((prev) => pruneSelectedIds(prev, ids));
  }, [liveResults]);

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
  const hasQueryOrFilters = Boolean(query.trim() || filterBadge > 0);
  const resultCountLabel = searchResultCountLabel({
    matchCount: results.length,
    hasQueryOrFilters,
    amountDisplayFormat,
  });
  const showResultCount = enterReady && !loading && !error;
  const allVisibleSelected =
    liveResults.length > 0 &&
    liveResults.every((r) => selectedIds.has(r.id));
  const blockReason = cashbackApplyBlockReason({
    accountWise,
    accountIds: filters.accountIds,
    rateCount: scopedRates.length,
    percentBp,
    selectedCount: selectedIds.size,
  });
  const dockHint = cashbackApplyDockHint(blockReason);
  const selectedRows = useMemo(
    () => results.filter((r) => selectedIds.has(r.id)),
    [results, selectedIds],
  );
  const confirmCopy =
    percentBp != null
      ? cashbackApplyConfirmCopy({
          percentLabel: formatPercentLabel(percentBp),
          selectedCount: selectedIds.size,
          overwriteCount: countCashbackOverwrites(
            selectedRows,
            percentBp,
          ),
        })
      : null;

  function onRemoveChip(chip: ActiveFilterChip) {
    if (params.lockAccount && chip.group === 'accounts') return;
    setFilters((prev) => removeActiveFilterChip(prev, chip));
  }

  function toggleRow(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function applyWrite() {
    if (!userId || percentBp == null || selectedIds.size === 0) return;
    setSaving(true);
    try {
      const db = await openAppDatabase();
      await updateTransactionsCashbackPercentBp(
        db,
        userId,
        [...selectedIds],
        percentBp,
      );
      setConfirmOpen(false);
      setSelectedIds(new Set());
      await load();
    } catch (e) {
      setConfirmOpen(false);
      showError('Could not apply cashback %', e);
    } finally {
      setSaving(false);
    }
  }

  if (!enterReady) {
    return <SheetEnterShell />;
  }

  if (!params.startIso || !params.endIso) {
    return (
      <Screen edges={['top', 'left', 'right', 'bottom']}>
        <EmptyState
          icon={CASHBACK_APPLY_ICON}
          title="Apply cashback %"
          body="Open this page from Cashback rates."
        />
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'left', 'right']}>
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

      {showResultCount ? (
        <View style={styles.countRow}>
          <Text
            style={styles.resultCount}
            accessibilityRole="text"
            accessibilityLabel={resultCountLabel}
          >
            {resultCountLabel}
          </Text>
          {results.length > 0 ? (
            <>
              <Text
                style={styles.resultCount}
                accessibilityRole="text"
                accessibilityLabel={cashbackApplySelectedCountLabel(
                  selectedIds.size,
                )}
              >
                {cashbackApplySelectedCountLabel(selectedIds.size)}
              </Text>
              <AppPressable
                accessibilityRole="button"
                accessibilityLabel={
                  allVisibleSelected ? 'Select none' : 'Select all'
                }
                onPress={() => {
                  if (allVisibleSelected) setSelectedIds(new Set());
                  else setSelectedIds(new Set(liveResults.map((r) => r.id)));
                }}
              >
                <Text style={styles.selectAll}>
                  {allVisibleSelected ? 'Select none' : 'Select all'}
                </Text>
              </AppPressable>
            </>
          ) : null}
        </View>
      ) : null}

      {activeChips.length > 0 ? (
        <TransactionSearchActiveChipStrip
          chips={activeChips}
          onRemove={onRemoveChip}
        />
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
        <MotionView>
        <View style={styles.resultsWrap}>
          <LedgerDaySectionList
            sections={sections}
            keyExtractor={(item) => item.id}
            bleedHorizontal={false}
            currencySymbol={currencySymbol}
            amountDisplayFormat={amountDisplayFormat}
            style={styles.listFlex}
            contentContainerStyle={styles.list}
            ListEmptyComponent={
              <LedgerDaySectionListEmpty>
                <EmptyState
                  icon={CASHBACK_APPLY_ICON}
                  title={hasQueryOrFilters ? 'No matches' : 'Apply cashback %'}
                  body={
                    hasQueryOrFilters
                      ? searchEmptyBody({ hasQueryOrFilters })
                      : 'Tick matching spends, pick a %, then Apply.'
                  }
                />
              </LedgerDaySectionListEmpty>
            }
            renderItem={({ item }) => {
              const on = selectedIds.has(item.id);
              const archived = cashbackApplyTouchesArchived(
                item,
                archivedAccountIds,
              );
              return (
                <View style={styles.selectRow}>
                  <AppPressable
                    accessibilityRole="checkbox"
                    accessibilityState={{
                      checked: on,
                      disabled: archived,
                    }}
                    accessibilityLabel={
                      archived
                        ? ARCHIVED_ACCOUNT_VIEW_ONLY_HINT
                        : on
                          ? 'Selected. Tap to unselect'
                          : 'Select this spend'
                    }
                    disabled={archived}
                    onPress={() => {
                      if (archived) return;
                      toggleRow(item.id);
                    }}
                    style={styles.checkboxHit}
                  >
                    <View
                      style={[styles.checkbox, on && styles.checkboxOn]}
                    >
                      {on ? (
                        <Ionicons
                          name="checkmark"
                          size={16}
                          color={colors.primaryInk}
                        />
                      ) : null}
                    </View>
                  </AppPressable>
                  <View style={styles.cardFlex}>
                    <GlobalTransactionLedgerCard
                      item={item}
                      currencySymbol={currencySymbol}
                      amountDisplayFormat={amountDisplayFormat}
                      applyScreenInset={false}
                      onPress={() => {
                        if (archived) return;
                        toggleRow(item.id);
                      }}
                    />
                  </View>
                </View>
              );
            }}
          />
        </View>
        </MotionView>
      )}

      <View style={styles.dock}>
        {dockHint ? <Text style={styles.dockHint}>{dockHint}</Text> : null}
        {rateOptions.length > 0 ? (
          <FilterChipStrip
            chips={rateOptions.map((r) => ({
              key: String(r.percentBp),
              label: r.label,
            }))}
            selectedKey={percentBp != null ? String(percentBp) : undefined}
            onSelect={(key) => setPercentBp(Number(key))}
            style={styles.rateStrip}
          />
        ) : null}
        <FormFooter
          onCancel={() => router.back()}
          onSave={() => {
            if (blockReason) return;
            setConfirmOpen(true);
          }}
          saveLabel={cashbackApplySaveLabel(selectedIds.size)}
          saveDisabled={blockReason != null}
          saving={saving}
        />
      </View>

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
        showCashbackFilter
        cashbackRates={cashbackRates}
        cashbackScope={accountWise ? 'account_wise' : 'global'}
        accountPickMode={accountWise ? 'single' : 'multi'}
        accountLocked={params.lockAccount}
      />

      <WarningDialog
        visible={confirmOpen && confirmCopy != null}
        title={confirmCopy?.title ?? ''}
        message={confirmCopy?.message}
        details={confirmCopy?.details}
        footnote={confirmCopy?.footnote}
        confirmLabel="Apply"
        cancelLabel="Keep editing"
        loading={saving}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={applyWrite}
      />
      {noticeDialog}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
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
  countRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[12],
    marginBottom: space[6],
  },
  resultCount: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    textAlign: 'center',
  },
  selectAll: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.primaryInk,
  },
  resultsWrap: {
    flex: 1,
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
    paddingBottom: space[16],
    flexGrow: 1,
  },
  selectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
  },
  checkboxHit: {
    flexShrink: 0,
    paddingVertical: space[2],
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.fieldBorder,
    backgroundColor: colors.surfaceHighlight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxOn: {
    borderColor: colors.primaryInk,
    backgroundColor: colors.primarySoft,
  },
  cardFlex: {
    flex: 1,
    minWidth: 0,
  },
  dock: {
    backgroundColor: colors.background,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.strokeStrong,
  },
  dockHint: {
    marginTop: space[8],
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.primaryInk,
    textAlign: 'center',
  },
  rateStrip: {
    marginTop: space[6],
    marginBottom: 0,
  },
});
