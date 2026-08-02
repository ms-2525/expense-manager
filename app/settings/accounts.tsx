/**
 * Masters → Accounts — Settings drill-down (PRD §12.9 / §12.10).
 * Flat list (same chrome as Account types) so A→Z / drag reorder is global.
 * Card: type, name, start date + opening balance, last txn date + current balance.
 */

import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  SlideInDown,
  useAnimatedRef,
} from 'react-native-reanimated';
import Sortable, {
  type SortableGridDragEndParams,
  type SortableGridRenderItem,
} from 'react-native-sortables';
import { AppPressable } from '@/ui/components/AppPressable';
import { motionDuration, motionEasing } from '@/ui/motion/tokens';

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
  listAccountCurrentBalances,
  listAccounts,
  listLastTransactionDates,
  openAppDatabase,
  reorderAccounts,
  type Account,
} from '@/storage/local';
import { getUserProfile } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';
import {
  EmojiIcon,
  resolveAccountEmoji,
} from '@/ui/components/EmojiIcon';
import { EmptyState } from '@/ui/components/EmptyState';
import { ManageListToolbar } from '@/ui/components/ManageListToolbar';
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
  const [lastTxnById, setLastTxnById] = useState<Map<string, string>>(
    () => new Map(),
  );
  const [balancesById, setBalancesById] = useState<Map<string, number>>(
    () => new Map(),
  );
  const [currencySymbol, setCurrencySymbol] = useState('₹');
  const [dateDisplayFormat, setDateDisplayFormat] =
    useState<DateDisplayFormat>(DEFAULT_DATE_DISPLAY_FORMAT);
  const [amountDisplayFormat, setAmountDisplayFormat] =
    useState<AmountDisplayFormat>(DEFAULT_AMOUNT_DISPLAY_FORMAT);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** On-demand Sortable — static by default for snappy back-nav (shared masters pattern). */
  const [reorderActive, setReorderActive] = useState(false);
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
      const [rows, lastDates, profile] = await Promise.all([
        listAccounts(db, userId),
        listLastTransactionDates(db, userId),
        getUserProfile(db, userId),
      ]);
      const balances = await listAccountCurrentBalances(db, userId, rows);
      setAccounts(rows);
      setLastTxnById(lastDates);
      setBalancesById(balances);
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
      return () => setReorderActive(false);
    }, [load]),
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

  const onDragEnd = useCallback(
    ({ data, fromIndex, toIndex }: SortableGridDragEndParams<Account>) => {
      if (!userId) return;
      if (fromIndex === toIndex) return;
      accountsRef.current = data;
      setAccounts(data);
      persistNames(data.map((a) => a.id));
    },
    [userId, persistNames],
  );

  const runAz = useCallback(
    async (direction: 'asc' | 'desc') => {
      if (!userId || busy) return;
      setError(null);
      // Same app-wide path as other manage lists: plan → paint → dense reorder.
      const plan = planAlphabeticalListOrder(accountsRef.current, {
        getId: (a) => a.id,
        getSortKey: (a) => a.name,
        direction,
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
    [userId, busy, load],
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

  const renderAccountCard = useCallback(
    (item: Account, mode: 'static' | 'sortable') => {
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
      const canReorder = accounts.length >= 2 && !busy;

      const head = (
        <>
          <EmojiIcon emoji={emoji} size="sm" />
          <View style={styles.rowHeadText}>
            <Text style={styles.typeLabel} numberOfLines={1}>
              {typeLabel}
            </Text>
            <Text style={styles.rowTitle} numberOfLines={1}>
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
              <Ionicons
                name="chevron-forward"
                size={18}
                color={colors.textMuted}
              />
              {mode === 'sortable' ? (
                <Sortable.Handle style={styles.handleWrap}>
                  <View style={styles.handleHit} pointerEvents="none">
                    <Ionicons name="menu" size={20} color={colors.textMuted} />
                  </View>
                </Sortable.Handle>
              ) : (
                <AppPressable
                  onPress={() => {
                    if (canReorder) setReorderActive(true);
                  }}
                  disabled={!canReorder}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Reorder accounts"
                  style={styles.handleHit}
                >
                  <Ionicons
                    name="menu"
                    size={20}
                    color={
                      canReorder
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
      accounts.length,
      amountDisplayFormat,
      balancesById,
      busy,
      currencySymbol,
      dateDisplayFormat,
      lastTxnById,
      openEdit,
      openLedger,
    ],
  );

  const renderSortableItem = useCallback<SortableGridRenderItem<Account>>(
    ({ item }) => renderAccountCard(item, 'sortable'),
    [renderAccountCard],
  );

  const listEnter = FadeIn.duration(motionDuration.fade).easing(
    motionEasing.enter,
  );
  const listExit = FadeOut.duration(motionDuration.fade).easing(
    motionEasing.exit,
  );
  const doneEnter = SlideInDown.duration(motionDuration.fade).easing(
    motionEasing.enter,
  );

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

      <Text style={styles.hint}>
        A→Z and Z→A sort by account name. Tap ☰ to reorder, then Done. Home shows
        accounts in the same order as this list.
      </Text>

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
          {reorderActive ? (
            <Animated.View
              key="accounts-sortable"
              entering={listEnter}
              exiting={listExit}
            >
              <Animated.View entering={doneEnter} style={styles.reorderBar}>
                <Text style={styles.reorderHint} numberOfLines={1}>
                  Drag ☰ to reorder
                </Text>
                <AppPressable
                  accessibilityRole="button"
                  accessibilityLabel="Done reordering"
                  onPress={() => setReorderActive(false)}
                  style={({ pressed }) => [
                    styles.doneBtn,
                    pressed && styles.doneBtnPressed,
                  ]}
                >
                  <Text style={styles.doneBtnText}>Done</Text>
                </AppPressable>
              </Animated.View>
              <Sortable.Grid
                columns={1}
                data={accounts}
                renderItem={renderSortableItem}
                keyExtractor={(item) => item.id}
                rowGap={space[8]}
                customHandle
                sortEnabled={!busy}
                strategy="insert"
                reorderTriggerOrigin="center"
                showDropIndicator
                dropIndicatorStyle={styles.dropIndicator}
                activeItemScale={1.04}
                activeItemOpacity={1}
                inactiveItemOpacity={0.55}
                inactiveItemScale={0.98}
                dragActivationDelay={120}
                overDrag="vertical"
                scrollableRef={scrollableRef}
                onDragEnd={onDragEnd}
              />
            </Animated.View>
          ) : (
            <Animated.View
              key="accounts-static"
              entering={listEnter}
              exiting={listExit}
              style={styles.staticList}
            >
              {accounts.map((item) => (
                <View key={item.id}>
                  {renderAccountCard(item, 'static')}
                </View>
              ))}
            </Animated.View>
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
  },
  handleHit: {
    padding: space[4],
    justifyContent: 'center',
    alignItems: 'center',
  },
  /** Was group header style — larger uppercase type label on each card. */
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
