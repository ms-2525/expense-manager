/**
 * Masters → Accounts — Settings drill-down (PRD §12.9 / §12.10).
 * Flat list by default; optional group-by-type (profile preference from
 * Account types). A→Z / drag reorders accounts only — within a type when
 * grouping is on. Card: type (when flat), name, start + opening, last txn + current.
 */

import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  useAnimatedRef,
} from 'react-native-reanimated';
import Sortable, {
  type SortableGridDragEndParams,
  type SortableGridRenderItem,
} from 'react-native-sortables';
import { AppPressable } from '@/ui/components/AppPressable';
import { SORTABLE_TAP_FAIL_DISTANCE } from '@/ui/components/pressMoveCancel';

import {
  accountTypeGroupKey,
  groupAccountsByTypeOrder,
  partitionAccountsByArchived,
  type AccountTypeGroup,
} from '@/domain/accounts';
import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  formatIsoForDisplay,
  formatLastTxnIsoForDisplay,
  type DateDisplayFormat,
} from '@/domain/dates';
import { planAlphabeticalListOrder } from '@/domain/listOrder';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  type AmountDisplayFormat,
} from '@/domain/money';
import { stockBalanceAmountDisplay } from '@/ui/presentation';
import { countBillTrackers } from '@/features/billTracker';
import {
  listAccountBalancesAndLastDates,
  listAccountIdsWithNotes,
  listAccountTypes,
  listAccountsIncludingArchived,
  openAppDatabase,
  reorderAccounts,
  type Account,
  type AccountTypeRow,
} from '@/storage/local';
import { getUserProfile } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';
import {
  ACCOUNT_TYPE_FILTER_ALL,
  AccountTypeFilterChips,
  AccountTypeGroupSection,
  buildAccountTypeFilterChips,
  filterAccountTypeGroups,
} from '@/ui/accounts/AccountTypeGroupingChrome';
import { filterRowsBySearchQuery } from '@/ui/masters/filterManageListByQuery';
import { useManageListSearch } from '@/ui/masters/useManageListSearch';
import { AccountNotesIconButton } from '@/ui/accounts/AccountNotesIconButton';
import {
  accountsSettingsLoadErrorMessage,
  accountsSettingsPaint,
} from '@/ui/accounts/accountsSettingsPaint';
import {
  EmojiIcon,
  resolveAccountEmoji,
} from '@/ui/components/EmojiIcon';
import { CollapsedArchiveSection } from '@/ui/components/CollapsedArchiveSection';
import { DashedFieldButton } from '@/ui/components/DashedFieldButton';
import { EmptyState } from '@/ui/components/EmptyState';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { LastTxnMetricTitle } from '@/ui/components/LastTxnMetricTitle';
import { GradientSurface } from '@/ui/components/GradientSurface';
import { SearchQueryField } from '@/ui/components/SearchQueryField';
import { ManageListToolbar } from '@/ui/components/ManageListToolbar';
import {
  MANAGE_SORTABLE_GRID_DRAG_PROPS,
  shouldMountManageSortable,
} from '@/ui/components/ManageSortableList';
import { Screen } from '@/ui/components/Screen';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import {
  colors,
  fonts,
  fontSize,
  iconSize,
  layout,
  radii,
  space,
  textStyles,
} from '@/ui/theme/tokens';

function formatDate(
  iso: string | null | undefined,
  dateDisplayFormat: DateDisplayFormat,
): string {
  if (!iso) return '—';
  try {
    return formatIsoForDisplay(iso, dateDisplayFormat, { withWeekday: false });
  } catch {
    return iso;
  }
}

export default function SettingsAccountsScreen() {
  const router = useRouter();
  const { userId } = useDataMode();
  const scrollableRef = useAnimatedRef<Animated.ScrollView>();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [archivedAccounts, setArchivedAccounts] = useState<Account[]>([]);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [accountTypes, setAccountTypes] = useState<AccountTypeRow[]>([]);
  const [groupAccountsByType, setGroupAccountsByType] = useState(false);
  const [lastTxnById, setLastTxnById] = useState<Map<string, string>>(
    () => new Map(),
  );
  const [balancesById, setBalancesById] = useState<Map<string, number>>(
    () => new Map(),
  );
  const [accountIdsWithNotes, setAccountIdsWithNotes] = useState<Set<string>>(
    () => new Set(),
  );
  const [currencySymbol, setCurrencySymbol] = useState('₹');
  const [dateDisplayFormat, setDateDisplayFormat] =
    useState<DateDisplayFormat>(DEFAULT_DATE_DISPLAY_FORMAT);
  const [amountDisplayFormat, setAmountDisplayFormat] =
    useState<AmountDisplayFormat>(DEFAULT_AMOUNT_DISPLAY_FORMAT);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** False on blur — drop Sortable trees before stack pop (grouped mode). */
  const [sortableEnabled, setSortableEnabled] = useState(true);
  const [typeFilter, setTypeFilter] = useState(ACCOUNT_TYPE_FILTER_ALL);
  const [billTrackerCount, setBillTrackerCount] = useState(0);
  const [collapsedTypeKeys, setCollapsedTypeKeys] = useState(
    () => new Set<string>(),
  );
  const accountsRef = useRef(accounts);
  accountsRef.current = accounts;

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      setError('Profile not ready. Restart the app and try again.');
      return;
    }
    try {
      const db = await openAppDatabase();
      const [rows, types, profile, trackerCount] = await Promise.all([
        listAccountsIncludingArchived(db, userId),
        listAccountTypes(db, userId),
        getUserProfile(db, userId),
        countBillTrackers(db, userId),
      ]);
      const { balancesById, lastTxnDateById } =
        await listAccountBalancesAndLastDates(db, userId, rows);
      const noteIds = await listAccountIdsWithNotes(db, userId);
      const { active, archived } = partitionAccountsByArchived(rows);
      setAccounts(active);
      setArchivedAccounts(archived);
      setAccountTypes(types);
      setLastTxnById(lastTxnDateById);
      setBalancesById(balancesById);
      setAccountIdsWithNotes(noteIds);
      setBillTrackerCount(trackerCount);
      setGroupAccountsByType(profile?.groupAccountsByType ?? false);
      if (profile) {
        setCurrencySymbol(profile.currencySymbol);
        setDateDisplayFormat(profile.dateDisplayFormat);
        setAmountDisplayFormat(profile.amountDisplayFormat);
      }
      setError(null);
    } catch (e) {
      setError(accountsSettingsLoadErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      setSortableEnabled(true);
      void load();
      return () => setSortableEnabled(false);
    }, [load]),
  );

  const groups: AccountTypeGroup<Account>[] = useMemo(() => {
    if (!groupAccountsByType) return [];
    return groupAccountsByTypeOrder(accounts, accountTypes);
  }, [groupAccountsByType, accounts, accountTypes]);

  useEffect(() => {
    if (!groupAccountsByType) {
      setTypeFilter(ACCOUNT_TYPE_FILTER_ALL);
      setCollapsedTypeKeys(new Set());
      return;
    }
    if (
      typeFilter !== ACCOUNT_TYPE_FILTER_ALL &&
      !groups.some((g) => g.key === typeFilter)
    ) {
      setTypeFilter(ACCOUNT_TYPE_FILTER_ALL);
    }
  }, [groupAccountsByType, groups, typeFilter]);

  const typeFilterChips = useMemo(
    () => buildAccountTypeFilterChips(groups, accounts.length),
    [groups, accounts.length],
  );

  const getAccountName = useCallback((row: Account) => row.name, []);
  const {
    searchOpen,
    searchQuery,
    setSearchQuery,
    visibleRows,
    searching,
    toggleSearch,
    closeSearch,
  } = useManageListSearch(accounts, getAccountName);

  const visibleArchived = useMemo(
    () =>
      filterRowsBySearchQuery(
        archivedAccounts,
        searchQuery,
        getAccountName,
      ),
    [archivedAccounts, searchQuery, getAccountName],
  );

  const visibleGroups = useMemo(() => {
    const typeVisible = filterAccountTypeGroups(groups, typeFilter);
    if (!searching) return typeVisible;
    return typeVisible
      .map((g) => ({
        ...g,
        items: filterRowsBySearchQuery(g.items, searchQuery, getAccountName),
      }))
      .filter((g) => g.items.length > 0);
  }, [groups, typeFilter, searching, searchQuery, getAccountName]);

  const onSelectTypeFilter = useCallback((key: string) => {
    setTypeFilter(key);
    if (key !== ACCOUNT_TYPE_FILTER_ALL) {
      setCollapsedTypeKeys((prev) => {
        if (!prev.has(key)) return prev;
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
    }
  }, []);

  const toggleTypeCollapsed = useCallback((key: string) => {
    setCollapsedTypeKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);

  const replaceGroupAccounts = useCallback(
    (groupKey: string, next: Account[]) => {
      setAccounts((prev) => {
        const rest = prev.filter(
          (a) => accountTypeGroupKey(a.type) !== groupKey,
        );
        const merged = [...rest, ...next];
        accountsRef.current = merged;
        return merged;
      });
    },
    [],
  );

  const persistNames = useCallback(
    (orderedIds: string[]) => {
      if (!userId) return;
      setBusy(true);
      void (async () => {
        try {
          const db = await openAppDatabase();
          await reorderAccounts(db, userId, orderedIds);
          const rows = await listAccountsIncludingArchived(db, userId);
          const { active, archived } = partitionAccountsByArchived(rows);
          accountsRef.current = active;
          setAccounts(active);
          setArchivedAccounts(archived);
        } catch (e) {
          setError(e instanceof Error ? e.message : 'Could not save order.');
          await load();
        } finally {
          setBusy(false);
        }
      })();
    },
    [userId, load],
  );

  const onFlatDragEnd = useCallback(
    ({ data, fromIndex, toIndex }: SortableGridDragEndParams<Account>) => {
      if (!userId) return;
      if (fromIndex === toIndex) return;
      accountsRef.current = data;
      setAccounts(data);
      persistNames(data.map((a) => a.id));
    },
    [userId, persistNames],
  );

  const onGroupDragEnd = useCallback(
    (
      groupKey: string,
      { data, fromIndex, toIndex }: SortableGridDragEndParams<Account>,
    ) => {
      if (!userId || fromIndex === toIndex) return;
      replaceGroupAccounts(groupKey, data);
      persistNames(data.map((a) => a.id));
    },
    [userId, replaceGroupAccounts, persistNames],
  );

  const runAz = useCallback(
    async (direction: 'asc' | 'desc') => {
      if (!userId || busy) return;
      setError(null);
      const plan = planAlphabeticalListOrder(accountsRef.current, {
        getId: (a) => a.id,
        getSortKey: (a) => a.name,
        direction,
        getPartitionKey: groupAccountsByType
          ? (a) => accountTypeGroupKey(a.type)
          : undefined,
      });
      accountsRef.current = plan.rows;
      setAccounts(plan.rows);
      setBusy(true);
      try {
        const db = await openAppDatabase();
        for (const ids of plan.orderedIdGroups) {
          if (ids.length === 0) continue;
          await reorderAccounts(db, userId, ids);
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Could not sort.');
        await load();
      } finally {
        setBusy(false);
      }
    },
    [userId, busy, load, groupAccountsByType],
  );

  const openEdit = useCallback(
    (id: string) => {
      router.push(`/accounts/${id}/edit` as Href);
    },
    [router],
  );

  const openLedger = useCallback(
    (id: string) => {
      router.push(`/accounts/${id}/ledger` as Href);
    },
    [router],
  );

  const openNotes = useCallback(
    (accountId: string) => {
      router.push(`/accounts/${accountId}/notes` as Href);
    },
    [router],
  );

  const renderAccountCard = useCallback(
    (
      item: Account,
      mode: 'static' | 'sortable',
      options: { showType: boolean },
    ) => {
      const emoji = resolveAccountEmoji(item.icon, item.type);
      const typeLabel = item.type?.trim() ? item.type.trim() : 'No type';
      const startDate = formatDate(item.openingAsOfDate, dateDisplayFormat);
      const lastTxnIso = lastTxnById.get(item.id);
      let lastTxnDate = 'No transactions';
      if (lastTxnIso) {
        try {
          lastTxnDate = formatLastTxnIsoForDisplay(
            lastTxnIso,
            dateDisplayFormat,
          );
        } catch {
          lastTxnDate = lastTxnIso;
        }
      }
      const opening = stockBalanceAmountDisplay(
        item.openingBalanceMinor,
        currencySymbol,
        amountDisplayFormat,
      );
      const currentMinor =
        balancesById.get(item.id) ?? item.openingBalanceMinor;
      const current = stockBalanceAmountDisplay(
        currentMinor,
        currencySymbol,
        amountDisplayFormat,
      );
      const { showType } = options;

      const head = (
        <>
          <EmojiIcon emoji={emoji} size="sm" />
          <View style={styles.rowHeadText}>
            {showType ? (
              <Text style={styles.typeLabel} numberOfLines={1}>
                {typeLabel}
              </Text>
            ) : null}
            <Text
              style={[styles.rowTitle, !showType && styles.rowTitleSolo]}
              numberOfLines={1}
            >
              {item.name}
            </Text>
          </View>
        </>
      );

      const metricsBody = (
        <>
          <View style={styles.metricRow}>
            <View style={styles.metricCell}>
              <Text style={styles.metricKey}>Start</Text>
              <Text style={styles.metricVal} numberOfLines={1}>
                {startDate}
              </Text>
            </View>
            <View style={styles.metricCell}>
              <Text style={styles.metricKey}>Opening</Text>
              <Text
                style={[
                  styles.metricVal,
                  styles.metricAmount,
                  {
                    color: opening.color,
                  },
                ]}
                numberOfLines={1}
              >
                {opening.text}
              </Text>
            </View>
          </View>
          <View style={styles.metricRow}>
            <View style={styles.metricCell}>
              <LastTxnMetricTitle
                lastTxnIso={lastTxnIso ?? null}
                style={styles.lastTxnTitle}
              />
              <Text style={styles.metricVal} numberOfLines={1}>
                {lastTxnDate}
              </Text>
            </View>
            <View style={styles.metricCell}>
              <Text style={styles.metricKey}>Current</Text>
              <Text
                style={[
                  styles.metricVal,
                  styles.metricAmount,
                  {
                    color: current.color,
                  },
                ]}
                numberOfLines={1}
              >
                {current.text}
              </Text>
            </View>
          </View>
        </>
      );

      return (
        <GradientSurface variant="custom" borderRadius={radii.md} style={styles.row}>
          <View style={styles.rowTop}>
            {mode === 'sortable' ? (
              <Sortable.Touchable
                onTap={() => openEdit(item.id)}
                failDistance={SORTABLE_TAP_FAIL_DISTANCE}
                style={styles.rowHead}
              >
                {head}
              </Sortable.Touchable>
            ) : (
              <AppPressable
                onPress={() => openEdit(item.id)}
                style={styles.rowHead}
                accessibilityRole="button"
              >
                {head}
              </AppPressable>
            )}
            <View style={styles.rowTrail}>
              <AccountNotesIconButton
                hasNotes={accountIdsWithNotes.has(item.id)}
                onPress={() => openNotes(item.id)}
              />
              <Ionicons
                name="chevron-forward"
                size={iconSize.chevron}
                color={colors.textMuted}
              />
              {mode === 'sortable' ? (
                <Sortable.Handle style={styles.handleWrap}>
                  <View
                    style={styles.handleHit}
                    pointerEvents="none"
                    collapsable={false}
                  >
                    <Ionicons name="menu" size={iconSize.tab} color={colors.textMuted} />
                  </View>
                </Sortable.Handle>
              ) : (
                <View
                  style={styles.handleHit}
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                >
                  <Ionicons
                    name="menu"
                    size={iconSize.tab}
                    color={colors.slateA45}
                  />
                </View>
              )}
            </View>
          </View>

          {mode === 'sortable' ? (
            <Sortable.Touchable
              onTap={() => openLedger(item.id)}
              failDistance={SORTABLE_TAP_FAIL_DISTANCE}
              style={styles.metrics}
            >
              {metricsBody}
            </Sortable.Touchable>
          ) : (
            <AppPressable
              onPress={() =>
                item.isArchived ? openEdit(item.id) : openLedger(item.id)
              }
              style={styles.metrics}
              accessibilityRole="button"
            >
              {metricsBody}
            </AppPressable>
          )}
        </GradientSurface>
      );
    },
    [
      amountDisplayFormat,
      balancesById,
      currencySymbol,
      dateDisplayFormat,
      lastTxnById,
      openEdit,
      openLedger,
      openNotes,
      accountIdsWithNotes,
    ],
  );

  const renderFlatSortableItem = useCallback<SortableGridRenderItem<Account>>(
    ({ item }) => renderAccountCard(item, 'sortable', { showType: true }),
    [renderAccountCard],
  );

  const hint = groupAccountsByType
    ? 'All / type chips filter the list. Tap a type header to collapse. Drag ☰ to reorder inside a type.'
    : 'A→Z and Z→A sort by account name. Drag ☰ to reorder. Home shows accounts in the same order as this list.';

  const paint = accountsSettingsPaint({
    loading,
    error,
    rowCount: accounts.length + archivedAccounts.length,
  });

  if (paint === 'loading') {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={styles.centered}>
          <LoadingSpinner />
        </View>
      </Screen>
    );
  }

  if (paint === 'error') {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={styles.centered}>
          <LoadErrorState
            title="Could not load accounts"
            body={error ?? 'Could not load accounts.'}
            onRetry={() => {
              setLoading(true);
              void load();
            }}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['left', 'right', 'bottom']} contentStyle={styles.body}>
      <ManageListToolbar
        busy={busy}
        addAccessibilityLabel="Add account"
        onAz={() => void runAz('asc')}
        onZa={() => void runAz('desc')}
        onSearch={toggleSearch}
        searchActive={searchOpen}
        onAdd={() => router.push('/accounts/new')}
      />
      {searchOpen ? (
        <SearchQueryField
          value={searchQuery}
          onChangeText={setSearchQuery}
          onClose={closeSearch}
        />
      ) : null}

      <DashedFieldButton
        label={
          billTrackerCount === 1
            ? 'Bill trackers · 1'
            : `Bill trackers · ${billTrackerCount}`
        }
        accessibilityLabel="Open bill trackers"
        onPress={() => router.push('/settings/bill-trackers' as Href)}
        style={styles.billTrackersDoor}
      />

      <Text style={styles.hint}>{hint}</Text>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {accounts.length === 0 && archivedAccounts.length === 0 ? (
        <EmptyState
          icon="card-outline"
          title="No accounts yet"
          body="Add a bank, credit card, cash, or wallet with opening balance and as-of date."
          actionLabel="Add account"
          onAction={() => router.push('/accounts/new')}
        />
      ) : searching &&
        visibleRows.length === 0 &&
        visibleArchived.length === 0 ? (
        <Text style={styles.empty}>No matches</Text>
      ) : (
        <Animated.ScrollView
          ref={scrollableRef}
          style={styles.flex}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          removeClippedSubviews={false}
        >
          {groupAccountsByType ? (
            <>
              <AccountTypeFilterChips
                chips={typeFilterChips}
                selectedKey={typeFilter}
                onSelect={onSelectTypeFilter}
              />
              {visibleGroups.map((group) => {
                const mountSortable = shouldMountManageSortable({
                  itemCount: group.items.length,
                  enabled: sortableEnabled && !busy && !searchOpen,
                });
                return (
                  <AccountTypeGroupSection
                    key={group.key || 'no-type'}
                    groupKey={group.key}
                    label={group.label}
                    count={group.items.length}
                    collapsed={collapsedTypeKeys.has(group.key)}
                    onToggleCollapse={() => toggleTypeCollapsed(group.key)}
                  >
                    {mountSortable ? (
                      <Sortable.Grid
                        {...MANAGE_SORTABLE_GRID_DRAG_PROPS}
                        data={group.items}
                        renderItem={({ item }) =>
                          renderAccountCard(item, 'sortable', {
                            showType: false,
                          })
                        }
                        keyExtractor={(item) => item.id}
                        rowGap={space[10]}
                        sortEnabled
                        dropIndicatorStyle={styles.dropIndicator}
                        scrollableRef={scrollableRef}
                        onDragEnd={(params) =>
                          onGroupDragEnd(group.key, params)
                        }
                      />
                    ) : (
                      <View style={styles.staticList}>
                        {group.items.map((item) => (
                          <View key={item.id}>
                            {renderAccountCard(item, 'static', {
                              showType: false,
                            })}
                          </View>
                        ))}
                      </View>
                    )}
                  </AccountTypeGroupSection>
                );
              })}
            </>
          ) : shouldMountManageSortable({
              itemCount: visibleRows.length,
              enabled: sortableEnabled && !busy && !searchOpen,
            }) ? (
            <Sortable.Grid
              {...MANAGE_SORTABLE_GRID_DRAG_PROPS}
              data={visibleRows}
              renderItem={renderFlatSortableItem}
              keyExtractor={(item) => item.id}
              rowGap={space[10]}
              sortEnabled
              dropIndicatorStyle={styles.dropIndicator}
              scrollableRef={scrollableRef}
              onDragEnd={onFlatDragEnd}
            />
          ) : (
            <View style={styles.staticList}>
              {visibleRows.map((item) => (
                <View key={item.id}>
                  {renderAccountCard(item, 'static', { showType: true })}
                </View>
              ))}
            </View>
          )}

          <CollapsedArchiveSection
            count={visibleArchived.length}
            open={archiveOpen}
            onToggle={() => setArchiveOpen((o) => !o)}
          >
            <View style={styles.staticList}>
              {visibleArchived.map((item) => (
                <View key={item.id} style={styles.archivedCard}>
                  {renderAccountCard(item, 'static', { showType: true })}
                </View>
              ))}
            </View>
          </CollapsedArchiveSection>
        </Animated.ScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  body: { flex: 1 },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hint: {
    ...textStyles.subtext,
    marginBottom: space[12],
  },
  billTrackersDoor: {
    marginBottom: space[12],
  },
  staticList: {
    gap: space[10],
  },
  archivedCard: {
    opacity: 0.78,
  },
  error: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
    marginBottom: space[8],
  },
  empty: {
    fontFamily: fonts.regular,
    fontSize: fontSize.base,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: space[24],
  },
  list: {
    paddingBottom: layout.screenBottomPadding,
  },
  row: {
    gap: space[10],
    paddingHorizontal: space[14],
    paddingVertical: space[14],
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[6],
  },
  rowHead: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[10],
  },
  rowHeadText: {
    flex: 1,
    minWidth: 0,
  },
  /** › and ☰ side-by-side at the top-right. */
  rowTrail: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
  },
  handleWrap: {
    flexShrink: 0,
    minWidth: 40,
    minHeight: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  handleHit: {
    minWidth: 40,
    minHeight: 40,
    padding: space[8],
    justifyContent: 'center',
    alignItems: 'center',
  },
  typeLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.base,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  rowTitle: {
    ...textStyles.titleAboveSubtext,
    marginTop: space[2],
    lineHeight: 20,
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : null),
  },
  rowTitleSolo: {
    marginTop: 0,
  },
  metrics: {
    gap: space[8],
    paddingTop: space[4],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.strokeStrong,
  },
  metricRow: {
    flexDirection: 'row',
    gap: space[10],
  },
  metricCell: {
    flex: 1,
    minWidth: 0,
    backgroundColor: colors.scrimSoft,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    paddingVertical: space[8],
    paddingHorizontal: space[10],
  },
  metricKey: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
    marginBottom: space[2],
  },
  lastTxnTitle: {
    marginBottom: space[2],
  },
  metricVal: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.md,
    color: colors.textSoft,
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : null),
  },
  metricAmount: {
    fontFamily: fonts.bold,
  },
  dropIndicator: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primaryInk,
    borderRadius: radii.card,
    borderStyle: 'dashed',
    borderWidth: 2,
  },
});
