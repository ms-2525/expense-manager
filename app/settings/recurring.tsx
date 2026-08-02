/**
 * Settings → Intelligence → Recurring — template list (PRD §13.1a).
 * Header: catch-up (always) + add. Catch-up lists all dues through today, not “today only”.
 */

import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation, useRouter, type Href } from 'expo-router';
import { useCallback, useLayoutEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  formatMoneyMinor,
  type AmountDisplayFormat,
} from '@/domain/money';
import { transactionPrimaryAmountMinor } from '@/domain/transactions';
import {
  listCatchUpCandidates,
  listRecurringTemplates,
  openAppDatabase,
  type RecurringTemplate,
} from '@/storage/local';
import { getUserProfile } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { EmptyState } from '@/ui/components/EmptyState';
import { GradientSurface } from '@/ui/components/GradientSurface';
import { HeaderIconButton } from '@/ui/components/AppHeader';
import { Screen } from '@/ui/components/Screen';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { patternSummary } from '@/ui/recurring/patternLabels';
import {
  colors,
  fonts,
  fontSize,
  layout,
  radii,
  settingsSectionAccents,
  space,
} from '@/ui/theme/tokens';

const accent = settingsSectionAccents.intelligence;

function amountMinor(t: RecurringTemplate): number {
  return transactionPrimaryAmountMinor(t);
}

export default function RecurringListScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const { userId } = useDataMode();
  const { showNotice, noticeDialog } = useNoticeDialog();
  const [rows, setRows] = useState<RecurringTemplate[]>([]);
  const [pendingCatchUp, setPendingCatchUp] = useState(0);
  const [currencySymbol, setCurrencySymbol] = useState('₹');
  const [amountFormat, setAmountFormat] = useState<AmountDisplayFormat>(
    DEFAULT_AMOUNT_DISPLAY_FORMAT,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      setError('Profile not ready. Restart the app and try again.');
      return;
    }
    setError(null);
    try {
      const db = await openAppDatabase();
      const [list, profile, candidates] = await Promise.all([
        listRecurringTemplates(db, userId),
        getUserProfile(db, userId),
        listCatchUpCandidates(db, userId),
      ]);
      setRows(list);
      setPendingCatchUp(candidates.length);
      if (profile) {
        setCurrencySymbol(profile.currencySymbol);
        setAmountFormat(profile.amountDisplayFormat);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load templates.');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const openCatchUp = useCallback(() => {
    // Pending = all scheduled dues from each template’s cursor through *today*
    // (cap 24 per template) — not “only transactions dated exactly today”.
    if (pendingCatchUp > 0) {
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
        <View style={styles.headerActions}>
          <View style={styles.catchUpHeaderWrap}>
            <HeaderIconButton
              icon="albums-outline"
              accessibilityLabel={
                pendingCatchUp > 0
                  ? `Review catch-up, ${pendingCatchUp} pending`
                  : 'Review catch-up'
              }
              onPress={openCatchUp}
            />
            {pendingCatchUp > 0 ? (
              <View style={styles.headerBadge} pointerEvents="none">
                <Text style={styles.headerBadgeText}>
                  {pendingCatchUp > 99 ? '99+' : String(pendingCatchUp)}
                </Text>
              </View>
            ) : null}
          </View>
          <HeaderIconButton
            icon="add-outline"
            accessibilityLabel="Add recurring template"
            onPress={() => router.push('/settings/recurring-new' as Href)}
          />
        </View>
      ),
    });
  }, [navigation, router, openCatchUp, pendingCatchUp]);

  return (
    <Screen edges={['bottom', 'left', 'right']}>
      <Text style={styles.hint}>
        Templates only — posted items appear in the ledger. Use catch-up (header)
        for missed dues through today.
      </Text>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.error}>{error}</Text>
          <AppPressable onPress={() => void load()}>
            <Text style={styles.retry}>Try again</Text>
          </AppPressable>
        </View>
      ) : rows.length === 0 ? (
        <EmptyState
          icon="repeat-outline"
          title="No recurring templates"
          body="Add rent, salary, or transfers that repeat. Catch-up will offer missed posts when you open the app."
          actionLabel="Add template"
          onAction={() => router.push('/settings/recurring-new' as Href)}
        />
      ) : (
        <ScrollView
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        >
          {rows.map((t) => {
            const title =
              t.name?.trim() ||
              (t.type === 'income'
                ? 'Income'
                : t.type === 'expense'
                  ? 'Expense'
                  : 'Transfer');
            const amount = formatMoneyMinor(
              amountMinor(t),
              currencySymbol,
              amountFormat,
            ).text;
            const schedule = patternSummary({
              pattern: t.pattern,
              weeklyWeekday: t.weeklyWeekday,
              weeklyDaysMask: t.weeklyDaysMask,
              monthDay: t.monthDay,
              annualMonth: t.annualMonth,
              annualDay: t.annualDay,
            });
            return (
              <AppPressable
                key={t.id}
                accessibilityRole="button"
                accessibilityLabel={`Edit ${title}`}
                onPress={() =>
                  router.push(
                    `/settings/recurring-edit?id=${encodeURIComponent(t.id)}` as Href,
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
                      { backgroundColor: accent.soft },
                    ]}
                  >
                    <Ionicons
                      name="repeat-outline"
                      size={20}
                      color={accent.solid}
                    />
                  </View>
                  <View style={styles.rowBody}>
                    <View style={styles.titleRow}>
                      <Text style={styles.title} numberOfLines={1}>
                        {title}
                      </Text>
                      {!t.isActive ? (
                        <View style={styles.pausedPill}>
                          <Text style={styles.pausedLabel}>Paused</Text>
                        </View>
                      ) : null}
                    </View>
                    <Text style={styles.meta} numberOfLines={1}>
                      {schedule} · {amount}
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
                    size={18}
                    color={colors.textMuted}
                  />
                </GradientSurface>
              </AppPressable>
            );
          })}
        </ScrollView>
      )}
      {noticeDialog}
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
  },
  catchUpHeaderWrap: {
    position: 'relative',
  },
  headerBadge: {
    position: 'absolute',
    top: -2,
    right: -4,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 4,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: accent.solid,
  },
  headerBadgeText: {
    fontFamily: fonts.bold,
    fontSize: 10,
    color: colors.background,
  },
  hint: {
    paddingHorizontal: layout.screenHorizontalPadding,
    paddingTop: space[8],
    paddingBottom: space[10],
    fontFamily: fonts.regular,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
  list: {
    paddingHorizontal: layout.screenHorizontalPadding,
    paddingBottom: space[32],
    gap: space[10],
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space[24],
  },
  error: {
    fontFamily: fonts.medium,
    fontSize: fontSize.md,
    color: colors.moneyNegative,
    textAlign: 'center',
    marginBottom: space[12],
  },
  retry: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.md,
    color: colors.primaryBright,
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
  pausedPill: {
    paddingHorizontal: space[8],
    paddingVertical: 2,
    borderRadius: radii.pill,
    backgroundColor: colors.btnWarningBg,
    borderWidth: 1,
    borderColor: colors.btnWarningBorder,
  },
  pausedLabel: {
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.btnWarningLabel,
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
