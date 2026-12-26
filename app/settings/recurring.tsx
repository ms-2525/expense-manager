/**
 * Settings → Intelligence → Recurring — template list (PRD §13.1a).
 * Header: catch-up (always) + add. Catch-up lists all dues through today, not “today only”.
 */

import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation, useRouter, type Href } from 'expo-router';
import { useCallback, useLayoutEffect, useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import { todayIsoLocal } from '@/domain/dates';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  type AmountDisplayFormat,
} from '@/domain/money';
import {
  listRecurringTemplates,
  openAppDatabase,
  type RecurringTemplate,
} from '@/storage/local';
import { getUserProfile } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { EmptyState } from '@/ui/components/EmptyState';
import { FilterChipStrip } from '@/ui/components/FilterChipStrip';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { GradientSurface } from '@/ui/components/GradientSurface';
import { HeaderIconButton, stackHeaderActionsStyle } from '@/ui/components/AppHeader';
import { Screen } from '@/ui/components/Screen';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { patternSummary } from '@/ui/recurring/patternLabels';
import { recurringListAmountDisplay } from '@/ui/recurring/recurringListAmount';
import {
  RECURRING_LIST_CHIP_TONE,
  buildRecurringListFilterChips,
  filterRecurringTemplates,
  isRecurringListFilterKey,
  recurringListStatusBucket,
  recurringListStatusPaint,
  recurringListStatusPillLabel,
  type RecurringListFilterKey,
} from '@/ui/recurring/recurringListFilter';
import { RecurringCatchUpHeaderButton } from '@/ui/recurring/RecurringCatchUpHeaderButton';
import { settingsCatchUpDoorOpens } from '@/ui/recurring/pendingCatchUpPaint';
import { usePendingCatchUpCount } from '@/ui/recurring/usePendingCatchUpCount';
import { useSoftRefreshLoading } from '@/ui/hooks/useSoftRefreshLoading';
import { listRefreshPaint } from '@/ui/presentation/listRefreshPaint';
import {
  colors,
  fonts,
  fontSize,
  iconSize,
  layout,
  radii,
  space,
} from '@/ui/theme/tokens';

export default function RecurringListScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const { userId } = useDataMode();
  const { showNotice, noticeDialog } = useNoticeDialog();
  const pendingCatchUp = usePendingCatchUpCount();
  const [rows, setRows] = useState<RecurringTemplate[]>([]);
  const [currencySymbol, setCurrencySymbol] = useState('₹');
  const [amountFormat, setAmountFormat] = useState<AmountDisplayFormat>(
    DEFAULT_AMOUNT_DISPLAY_FORMAT,
  );
  const { loading, setLoading, beginSoftLoad, markSoftPainted } =
    useSoftRefreshLoading();
  const [error, setError] = useState<string | null>(null);
  const [filterKey, setFilterKey] = useState<RecurringListFilterKey>('all');
  const todayIso = todayIsoLocal();

  const filterChips = useMemo(
    () => buildRecurringListFilterChips(rows, todayIso),
    [rows, todayIso],
  );
  const visibleRows = useMemo(
    () => filterRecurringTemplates(rows, filterKey, todayIso),
    [rows, filterKey, todayIso],
  );

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      setError('Profile not ready. Restart the app and try again.');
      return;
    }
    beginSoftLoad('recurring-list');
    setError(null);
    try {
      const db = await openAppDatabase();
      const [list, profile] = await Promise.all([
        listRecurringTemplates(db, userId),
        getUserProfile(db, userId),
      ]);
      setRows(list);
      if (profile) {
        setCurrencySymbol(profile.currencySymbol);
        setAmountFormat(profile.amountDisplayFormat);
      }
      markSoftPainted('recurring-list');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load templates.');
    } finally {
      setLoading(false);
    }
  }, [userId, beginSoftLoad, markSoftPainted, setLoading]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const openCatchUp = useCallback(() => {
    // Pending = scheduled dues through *today* (cap per template), not “today only”.
    if (settingsCatchUpDoorOpens(pendingCatchUp)) {
      router.push('/recurring-catch-up' as Href);
      return;
    }
    showNotice(
      'Nothing to catch up',
      'No pending recurring items through today. Catch-up only offers scheduled dates that are due on or before today and not yet accepted or cancelled.',
    );
  }, [pendingCatchUp, router, showNotice]);

  // Catch-up always + add on title right (ledger-style multi-action header).
  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <View style={stackHeaderActionsStyle.row}>
          <RecurringCatchUpHeaderButton
            pendingCount={pendingCatchUp.count}
            onPress={openCatchUp}
          />
          <HeaderIconButton
            icon="add-outline"
            accessibilityLabel="Add recurring template"
            onPress={() => router.push('/settings/recurring-new' as Href)}
          />
        </View>
      ),
    });
  }, [navigation, router, openCatchUp, pendingCatchUp]);

  const paint = listRefreshPaint({
    loading,
    error,
    rowCount: rows.length,
  });

  return (
    <Screen edges={['bottom', 'left', 'right']}>
      <Text style={styles.hint}>
        Templates only — posted items appear in the ledger. Use catch-up (header)
        for missed dues through today.
      </Text>

      {paint === 'loading' ? (
        <View style={styles.center}>
          <LoadingSpinner />
        </View>
      ) : paint === 'error' ? (
        <View style={styles.center}>
          <LoadErrorState
            title="Could not load templates"
            body={error ?? 'Could not load templates.'}
            onRetry={() => void load()}
          />
        </View>
      ) : rows.length === 0 ? (
        <EmptyState
          icon="repeat-outline"
          title="No recurring templates"
          body="Add rent, salary, or transfers that repeat. Use catch-up from Home or this screen when posts are due."
          actionLabel="Add template"
          onAction={() => router.push('/settings/recurring-new' as Href)}
        />
      ) : (
        <>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <FilterChipStrip
          chips={filterChips.map((c) => ({
            key: c.key,
            label: c.label,
            count: c.count,
            tone: RECURRING_LIST_CHIP_TONE[c.key],
            accessibilityLabel: `${c.label}, ${c.count} templates`,
          }))}
          selectedKey={filterKey}
          onSelect={(key) => {
            if (isRecurringListFilterKey(key)) setFilterKey(key);
          }}
        />
        {visibleRows.length === 0 ? (
          <EmptyState
            icon="filter-outline"
            title="No templates in this filter"
            body="Try All, or another status."
          />
        ) : (
        <ScrollView
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        >
          {visibleRows.map((t) => {
            const title =
              t.name?.trim() ||
              (t.type === 'income'
                ? 'Income'
                : t.type === 'expense'
                  ? 'Expense'
                  : 'Transfer');
            const amount = recurringListAmountDisplay(
              t,
              currencySymbol,
              amountFormat,
            );
            const schedule = patternSummary({
              pattern: t.pattern,
              weeklyWeekday: t.weeklyWeekday,
              weeklyDaysMask: t.weeklyDaysMask,
              monthDay: t.monthDay,
              annualMonth: t.annualMonth,
              annualDay: t.annualDay,
            });
            const status = recurringListStatusBucket(t, todayIso);
            const paint = recurringListStatusPaint(status);
            const pill = recurringListStatusPillLabel(status);
            return (
              <AppPressable
                key={t.id}
                accessibilityRole="button"
                accessibilityLabel={
                  pill ? `View ${title}, ${pill}` : `View ${title}`
                }
                onPress={() =>
                  router.push(
                    `/settings/recurring-detail?id=${encodeURIComponent(t.id)}` as Href,
                  )
                }
                style={({ pressed }) => [
                  styles.rowPress,
                  pressed && styles.pressed,
                ]}
              >
                <GradientSurface variant="custom" style={styles.row}>
                  <View
                    style={[
                      styles.iconWell,
                      { backgroundColor: paint.well },
                    ]}
                  >
                    <Ionicons
                      name="repeat-outline"
                      size={iconSize.tab}
                      color={paint.icon}
                    />
                  </View>
                  <View style={styles.rowBody}>
                    <View style={styles.titleRow}>
                      <Text style={styles.title} numberOfLines={1}>
                        {title}
                      </Text>
                      {pill ? (
                        <View
                          style={[
                            styles.statusPill,
                            {
                              backgroundColor: paint.pillBg,
                              borderColor: paint.pillBorder,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.statusPillLabel,
                              { color: paint.pillLabel },
                            ]}
                          >
                            {pill}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                    <Text style={styles.meta} numberOfLines={1}>
                      {schedule} ·{' '}
                      <Text style={{ color: amount.color }}>{amount.text}</Text>
                    </Text>
                    <Text style={styles.typeLabel}>
                      {t.type === 'income'
                        ? 'Income'
                        : t.type === 'expense'
                          ? 'Expense'
                          : 'Transfer'}
                    </Text>
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={iconSize.chevron}
                    color={colors.textMuted}
                  />
                </GradientSurface>
              </AppPressable>
            );
          })}
        </ScrollView>
        )}
        </>
      )}
      {noticeDialog}
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Screen already applies the global 12px L/R inset — do not pad again.
  hint: {
    paddingTop: space[8],
    paddingBottom: space[10],
    fontFamily: fonts.regular,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
  error: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
    marginBottom: space[8],
  },
  list: {
    paddingBottom: layout.screenBottomPadding,
    gap: space[10],
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space[24],
  },
  rowPress: { borderRadius: radii.card },
  pressed: { opacity: 0.92 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[12],
    padding: space[14],
  },
  iconWell: {
    width: 40,
    height: 40,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBody: { flex: 1, minWidth: 0 },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
  },
  title: {
    flexShrink: 1,
    fontFamily: fonts.semibold,
    fontSize: fontSize.md,
    color: colors.textPrimary,
  },
  statusPill: {
    paddingHorizontal: space[8],
    paddingVertical: 2,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  statusPillLabel: {
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
  },
  meta: {
    marginTop: 2,
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textSoft,
  },
  typeLabel: {
    marginTop: 2,
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    textTransform: 'capitalize',
  },
});
