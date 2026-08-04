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
  ActivityIndicator,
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
import { fadeSceneMotion, sheetChromeMotion } from '@/ui/motion';

import {
  accountTypeGroupKey,
  groupAccountsByTypeOrder,
  type AccountTypeGroup,
} from '@/domain/accounts';
import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  formatIsoForDisplay,
  type DateDisplayFormat,
} from '@/domain/dates';
import { planAlphabeticalListOrder } from '@/domain/listOrder';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  formatMoneyMinor,
  type AmountDisplayFormat,
} from '@/domain/money';
import { moneyColorRoleForMinor } from '@/ui/presentation';
import {
  listAccountBalancesAndLastDates,
  listAccountIdsWithNotes,
  listAccountTypes,
  listAccounts,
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
import { AccountNotesIconButton } from '@/ui/accounts/AccountNotesIconButton';
import {
  EmojiIcon,
  resolveAccountEmoji,
} from '@/ui/components/EmojiIcon';
import { EmptyState } from '@/ui/components/EmptyState';
import { ManageListToolbar } from '@/ui/components/ManageListToolbar';
import { MANAGE_SORTABLE_GRID_DRAG_PROPS } from '@/ui/components/ManageSortableList';
import { Screen } from '@/ui/components/Screen';
import {
  colors,
  fonts,
  fontSize,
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
  /**
   * Flat mode: 'flat' when reordering whole list.
   * Grouped mode: group key being reordered (at most one).
   */
  const [reorderKey, setReorderKey] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState(ACCOUNT_TYPE_FILTER_ALL);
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
    setError(null);
    try {
      const db = await openAppDatabase();
      const [rows, types, profile] = await Promise.all([
        listAccounts(db, userId),
        listAccountTypes(db, userId),
        getUserProfile(db, userId),
      ]);
      const { balancesById, lastTxnDateById } =
        await listAccountBalancesAndLastDates(db, userId, rows);
      const noteIds = await listAccountIdsWithNotes(db, userId);
      setAccounts(rows);
      setAccountTypes(types);
      setLastTxnById(lastTxnDateById);
      setBalancesById(balancesById);
      setAccountIdsWithNotes(noteIds);
      setGroupAccountsByType(profile?.groupAccountsByType ?? false);
      if (profile) {
        setCurrencySymbol(profile.currencySymbol);
        setDateDisplayFormat(profile.dateDisplayFormat);
        setAmountDisplayFormat(profile.amountDisplayFormat);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load accounts.');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      void load();
      return () => setReorderKey(null);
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
      setReorderKey(null);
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

  const visibleGroups = useMemo(
    () => filterAccountTypeGroups(groups, typeFilter),
    [groups, typeFilter],
  );

  const onSelectTypeFilter = useCallback((key: string) => {
    setTypeFilter(key);
    setReorderKey(null);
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
    setReorderKey((current) => (current === key ? null : current));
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
          const rows = await listAccounts(db, userId);
          accountsRef.current = rows;
          setAccounts(rows);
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
      options: { showType: boolean; canStartReorder: boolean; onStartReorder: () => void },
    ) => {
      const emoji = resolveAccountEmoji(item.icon, item.type);
      const typeLabel = item.type?.trim() ? item.type.trim() : 'No type';
      const startDate = formatDate(item.openingAsOfDate, dateDisplayFormat);
      const lastTxnIso = lastTxnById.get(item.id);
      const lastTxnDate = lastTxnIso
        ? formatDate(lastTxnIso, dateDisplayFormat)
        : 'No transactions';
      const opening = formatMoneyMinor(
        item.openingBalanceMinor,
        currencySymbol,
        amountDisplayFormat,
      );
      const currentMinor =
        balancesById.get(item.id) ?? item.openingBalanceMinor;
      const current = formatMoneyMinor(
        currentMinor,
        currencySymbol,
        amountDisplayFormat,
      );
      const { showType, canStartReorder, onStartReorder } = options;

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
                    color:
                      moneyColorRoleForMinor(opening.minor) === 'positive'
                        ? colors.moneyPositive
                        : moneyColorRoleForMinor(opening.minor) === 'negative'
                          ? colors.moneyNegative
                          : colors.textPrimary,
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
              <Text style={styles.metricKey}>Last txn</Text>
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
                    color:
                      moneyColorRoleForMinor(current.minor) === 'positive'
                        ? colors.moneyPositive
                        : moneyColorRoleForMinor(current.minor) === 'negative'
                          ? colors.moneyNegative
                          : colors.textPrimary,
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
        <View style={styles.row}>
          <View style={styles.rowTop}>
            {mode === 'sortable' ? (
              <Sortable.Touchable
                onTap={() => openEdit(item.id)}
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
                size={18}
                color={colors.textMuted}
              />
              {mode === 'sortable' ? (
                <Sortable.Handle style={styles.handleWrap}>
                  <View
                    style={styles.handleHit}
                    pointerEvents="none"
                    collapsable={false}
                  >
                    <Ionicons name="menu" size={20} color={colors.textMuted} />
                  </View>
                </Sortable.Handle>
              ) : (
                <AppPressable
                  onPress={() => {
                    if (canStartReorder) onStartReorder();
                  }}
                  disabled={!canStartReorder}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Reorder accounts"
                  style={styles.handleHit}
                >
                  <Ionicons
                    name="menu"
                    size={20}
                    color={
                      canStartReorder
                        ? colors.textMuted
                        : 'rgba(127, 139, 164, 0.45)'
                    }
                  />
                </AppPressable>
              )}
            </View>
          </View>

          {mode === 'sortable' ? (
            <Sortable.Touchable
              onTap={() => openLedger(item.id)}
              style={styles.metrics}
            >
              {metricsBody}
            </Sortable.Touchable>
          ) : (
            <AppPressable
              onPress={() => openLedger(item.id)}
              style={styles.metrics}
              accessibilityRole="button"
            >
              {metricsBody}
            </AppPressable>
          )}
        </View>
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
    ({ item }) =>
      renderAccountCard(item, 'sortable', {
        showType: true,
        canStartReorder: false,
        onStartReorder: () => {},
      }),
    [renderAccountCard],
  );

  const listMotion = fadeSceneMotion();
  const chromeMotion = sheetChromeMotion();

  const hint = groupAccountsByType
    ? 'All / type chips filter the list. Tap a type header to collapse. A→Z and ☰ only reorder inside a type.'
    : 'A→Z and Z→A sort by account name. Drag ☰ to reorder. Home shows accounts in the same order as this list.';

  if (loading) {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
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
        onAdd={() => router.push('/accounts/new')}
      />

      <Text style={styles.hint}>{hint}</Text>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {accounts.length === 0 ? (
        <EmptyState
          icon="card-outline"
          title="No accounts yet"
          body="Add a bank, credit card, cash, or wallet with opening balance and as-of date."
          actionLabel="Add account"
          onAction={() => router.push('/accounts/new')}
        />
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
                const groupReordering = reorderKey === group.key;
                const canReorderGroup = group.items.length >= 2 && !busy;
                const sumMinor = group.items.reduce(
                  (acc, item) =>
                    acc +
                    (balancesById.get(item.id) ?? item.openingBalanceMinor),
                  0,
                );
                return (
                  <AccountTypeGroupSection
                    key={group.key || 'no-type'}
                    groupKey={group.key}
                    label={group.label}
                    count={group.items.length}
                    sumMinor={sumMinor}
                    currencySymbol={currencySymbol}
                    amountDisplayFormat={amountDisplayFormat}
                    collapsed={collapsedTypeKeys.has(group.key)}
                    onToggleCollapse={() => toggleTypeCollapsed(group.key)}
                  >
                    {groupReordering ? (
                      <Animated.View
                        key={`sortable-${group.key}`}
                        entering={listMotion.entering}
                        exiting={listMotion.exiting}
                      >
                        <Animated.View
                          entering={chromeMotion.entering}
                          style={styles.reorderBar}
                        >
                          <Text style={styles.reorderHint} numberOfLines={1}>
                            Drag ☰ to reorder in {group.label}
                          </Text>
                          <AppPressable
                            accessibilityRole="button"
                            accessibilityLabel="Done reordering"
                            onPress={() => setReorderKey(null)}
                            style={({ pressed }) => [
                              styles.doneBtn,
                              pressed && styles.doneBtnPressed,
                            ]}
                          >
                            <Text style={styles.doneBtnText}>Done</Text>
                          </AppPressable>
                        </Animated.View>
                        <Sortable.Grid
                          {...MANAGE_SORTABLE_GRID_DRAG_PROPS}
                          data={group.items}
                          renderItem={({ item }) =>
                            renderAccountCard(item, 'sortable', {
                              showType: false,
                              canStartReorder: false,
                              onStartReorder: () => {},
                            })
                          }
                          keyExtractor={(item) => item.id}
                          rowGap={space[8]}
                          sortEnabled={!busy && group.items.length >= 2}
                          dropIndicatorStyle={styles.dropIndicator}
                          scrollableRef={scrollableRef}
                          onDragEnd={(params) =>
                            onGroupDragEnd(group.key, params)
                          }
                        />
                      </Animated.View>
                    ) : (
                      <View style={styles.staticList}>
                        {group.items.map((item) => (
                          <View key={item.id}>
                            {renderAccountCard(item, 'static', {
                              showType: false,
                              canStartReorder: canReorderGroup,
                              onStartReorder: () => setReorderKey(group.key),
                            })}
                          </View>
                        ))}
                      </View>
                    )}
                  </AccountTypeGroupSection>
                );
              })}
            </>
          ) : (
            <Sortable.Grid
              {...MANAGE_SORTABLE_GRID_DRAG_PROPS}
              data={accounts}
              renderItem={renderFlatSortableItem}
              keyExtractor={(item) => item.id}
              rowGap={space[8]}
              sortEnabled={!busy && accounts.length >= 2}
              dropIndicatorStyle={styles.dropIndicator}
              scrollableRef={scrollableRef}
              onDragEnd={onFlatDragEnd}
            />
          )}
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
  staticList: {
    gap: space[8],
  },
  reorderBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[10],
    marginBottom: space[10],
    paddingHorizontal: space[4],
  },
  reorderHint: {
    flex: 1,
    minWidth: 0,
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  doneBtn: {
    paddingHorizontal: space[12],
    paddingVertical: space[6],
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.primaryBright,
    backgroundColor: colors.primarySoft,
  },
  doneBtnPressed: {
    opacity: 0.75,
  },
  doneBtnText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.primaryBright,
  },
  error: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
    marginBottom: space[8],
  },
  list: {
    paddingBottom: space[24],
  },
  row: {
    gap: space[10],
    paddingHorizontal: space[12],
    paddingVertical: space[12],
    borderRadius: radii.card,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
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
    backgroundColor: 'rgba(0, 8, 20, 0.35)',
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
    borderColor: colors.primaryBright,
    borderRadius: radii.card,
    borderStyle: 'dashed',
    borderWidth: 2,
  },
});
