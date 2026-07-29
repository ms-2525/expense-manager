import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  type DateDisplayFormat,
} from '@/domain/dates';
import {
  currentBalanceMinor,
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  formatMoneyMinor,
  type AmountDisplayFormat,
  type MoneyColorRole,
} from '@/domain/money';
import {
  listAccounts,
  listLastTransactionDates,
  openAppDatabase,
  type Account,
} from '@/storage/local';
import { getUserProfile } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { AccountCard } from '@/ui/components/AccountCard';
import {
  AppHeader,
  HeaderIconButton,
} from '@/ui/components/AppHeader';
import { EmptyState } from '@/ui/components/EmptyState';
import { useTabBarScrollPadding } from '@/ui/components/FloatingTabBar';
import { Screen } from '@/ui/components/Screen';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

type HomeState = {
  accounts: Account[];
  lastTxnById: Map<string, string>;
  currencySymbol: string;
  dateDisplayFormat: DateDisplayFormat;
  amountDisplayFormat: AmountDisplayFormat;
  loading: boolean;
  error: string | null;
};

type PeriodKey = 'day' | 'week' | 'month' | 'year';

const PERIOD_OPTIONS: { key: PeriodKey; title: string }[] = [
  { key: 'day', title: 'Today' },
  { key: 'week', title: 'This week' },
  { key: 'month', title: 'This month' },
  { key: 'year', title: 'Financial year' },
];

function periodDisplayLabel(key: PeriodKey): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.toLocaleString('en-US', { month: 'short' });
  switch (key) {
    case 'day': {
      const day = now.toLocaleString('en-US', {
        day: 'numeric',
        month: 'short',
      });
      return `Today · ${day} ${year}`;
    }
    case 'week':
      return `This week · Mon start`;
    case 'month':
      return `This month · ${month} ${year}`;
    case 'year': {
      // FY default April (PRD) — display only until ticket 08 wires profile.
      const fyStart = now.getMonth() >= 3 ? year : year - 1;
      return `FY ${fyStart}–${String(fyStart + 1).slice(2)}`;
    }
    default:
      return 'This month';
  }
}

function moneyColor(role: MoneyColorRole): string {
  if (role === 'positive') return colors.moneyPositive;
  if (role === 'negative') return colors.moneyNegative;
  return colors.textPrimary;
}

type SummaryWidget = {
  id: string;
  label: string;
  amountMinor: number;
  hint: string;
};

const WIDGET_GAP = space[8];
/** Horizontal inset matches Screen body padding. */
const SCREEN_PAD = space[16];

export default function HomeScreen() {
  const tabBarScrollPad = useTabBarScrollPadding();
  const router = useRouter();
  const { userId } = useDataMode();
  const { width: windowWidth } = useWindowDimensions();
  const pageWidth = windowWidth - SCREEN_PAD * 2;
  const widgetWidth = (pageWidth - WIDGET_GAP) / 2;

  const [period, setPeriod] = useState<PeriodKey>('month');
  const [periodOpen, setPeriodOpen] = useState(false);
  const [widgetPage, setWidgetPage] = useState(0);

  const [state, setState] = useState<HomeState>({
    accounts: [],
    lastTxnById: new Map(),
    currencySymbol: '₹',
    dateDisplayFormat: DEFAULT_DATE_DISPLAY_FORMAT,
    amountDisplayFormat: DEFAULT_AMOUNT_DISPLAY_FORMAT,
    loading: true,
    error: null,
  });

  const load = useCallback(async () => {
    if (!userId) {
      setState((s) => ({
        ...s,
        loading: false,
        error: 'Profile not ready. Restart the app and try again.',
      }));
      return;
    }
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const db = await openAppDatabase();
      const [accounts, lastDates, profile] = await Promise.all([
        listAccounts(db, userId),
        listLastTransactionDates(db, userId),
        getUserProfile(db, userId),
      ]);
      setState({
        accounts,
        lastTxnById: lastDates,
        currencySymbol: profile?.currencySymbol ?? '₹',
        dateDisplayFormat:
          profile?.dateDisplayFormat ?? DEFAULT_DATE_DISPLAY_FORMAT,
        amountDisplayFormat:
          profile?.amountDisplayFormat ?? DEFAULT_AMOUNT_DISPLAY_FORMAT,
        loading: false,
        error: null,
      });
    } catch (e) {
      setState((s) => ({
        ...s,
        loading: false,
        error: e instanceof Error ? e.message : 'Could not load home.',
      }));
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const balances = useMemo(
    () =>
      state.accounts.map((a) => ({
        account: a,
        balance: currentBalanceMinor(a.openingBalanceMinor, 0),
      })),
    [state.accounts],
  );

  const liquidTotal = useMemo(
    () =>
      balances
        .filter((b) => !b.account.isCreditCard)
        .reduce((sum, b) => sum + b.balance, 0),
    [balances],
  );

  const cardTotal = useMemo(
    () =>
      balances
        .filter((b) => b.account.isCreditCard)
        .reduce((sum, b) => sum + b.balance, 0),
    [balances],
  );

  const allTotal = useMemo(
    () => balances.reduce((sum, b) => sum + b.balance, 0),
    [balances],
  );

  const widgets = useMemo((): SummaryWidget[] => {
    return [
      {
        id: 'liquid',
        label: 'Liquid',
        amountMinor: liquidTotal,
        hint: 'Bank · cash · wallet',
      },
      {
        id: 'cards',
        label: 'Cards',
        amountMinor: cardTotal,
        hint: 'Credit outstanding',
      },
      {
        id: 'total',
        label: 'All accounts',
        amountMinor: allTotal,
        hint: 'Liquid + cards',
      },
      {
        id: 'period-income',
        label: 'Period income',
        amountMinor: 0,
        hint: 'Stats soon',
      },
    ];
  }, [liquidTotal, cardTotal, allTotal]);

  const widgetPages = useMemo(() => {
    const pages: SummaryWidget[][] = [];
    for (let i = 0; i < widgets.length; i += 2) {
      pages.push(widgets.slice(i, i + 2));
    }
    return pages;
  }, [widgets]);

  return (
    <Screen edges={['top', 'left', 'right']}>
      <AppHeader
        title="Overview"
        right={
          <HeaderIconButton
            icon="search-outline"
            accessibilityLabel="Search"
            onPress={() =>
              Alert.alert(
                'Search',
                'Search by payee, remarks, and T-id arrives with transactions.',
              )
            }
          />
        }
      />

      {state.loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : state.error ? (
        <View style={styles.centered}>
          <Text style={styles.error}>{state.error}</Text>
          <Pressable onPress={() => void load()}>
            <Text style={styles.retry}>Try again</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView
          style={styles.flex}
          contentContainerStyle={{ paddingBottom: tabBarScrollPad }}
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled
        >
          {/* Period dropdown — border on View (Android-safe). */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Period: ${periodDisplayLabel(period)}`}
            accessibilityState={{ expanded: periodOpen }}
            onPress={() => setPeriodOpen(true)}
            style={({ pressed }) => pressed && styles.pressed}
          >
            <View style={styles.periodField}>
              <Ionicons
                name="calendar-outline"
                size={16}
                color={colors.primaryBright}
              />
              <Text style={styles.periodText} numberOfLines={1}>
                {periodDisplayLabel(period)}
              </Text>
              <Ionicons
                name="chevron-down"
                size={16}
                color={colors.textMuted}
              />
            </View>
          </Pressable>

          <Modal
            visible={periodOpen}
            animationType="slide"
            transparent
            onRequestClose={() => setPeriodOpen(false)}
          >
            <View style={styles.sheetRoot}>
              <Pressable
                style={styles.sheetBackdrop}
                onPress={() => setPeriodOpen(false)}
                accessibilityRole="button"
                accessibilityLabel="Close period picker"
              />
              <View style={styles.sheet}>
                <Text style={styles.sheetTitle}>Period</Text>
                {PERIOD_OPTIONS.map((opt) => {
                  const selected = period === opt.key;
                  return (
                    <Pressable
                      key={opt.key}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={() => {
                        setPeriod(opt.key);
                        setPeriodOpen(false);
                      }}
                      style={[
                        styles.sheetRow,
                        selected && styles.sheetRowSelected,
                      ]}
                    >
                      <View style={styles.sheetRowText}>
                        <Text
                          style={[
                            styles.sheetRowLabel,
                            selected && styles.sheetRowLabelSelected,
                          ]}
                        >
                          {opt.title}
                        </Text>
                        <Text style={styles.sheetRowHint} numberOfLines={1}>
                          {periodDisplayLabel(opt.key)}
                        </Text>
                      </View>
                      {selected ? (
                        <Ionicons
                          name="checkmark"
                          size={20}
                          color={colors.primaryBright}
                        />
                      ) : (
                        <View style={styles.checkSpacer} />
                      )}
                    </Pressable>
                  );
                })}
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setPeriodOpen(false);
                    Alert.alert(
                      'Custom range',
                      'Custom dates (max 360 days) arrive with Home period stats.',
                    );
                  }}
                  style={styles.sheetRow}
                >
                  <View style={styles.sheetRowText}>
                    <Text style={styles.sheetRowLabel}>Custom range…</Text>
                    <Text style={styles.sheetRowHint}>Coming with period stats</Text>
                  </View>
                  <View style={styles.checkSpacer} />
                </Pressable>
              </View>
            </View>
          </Modal>

          {/* Summary widgets — 2 per page, swipe for more. */}
          {balances.length > 0 ? (
            <View style={styles.widgetBlock}>
              <ScrollView
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                decelerationRate="fast"
                nestedScrollEnabled
                onMomentumScrollEnd={(e) => {
                  const x = e.nativeEvent.contentOffset.x;
                  const page = Math.round(x / pageWidth);
                  setWidgetPage(
                    Math.max(0, Math.min(page, widgetPages.length - 1)),
                  );
                }}
              >
                {widgetPages.map((pair, pageIndex) => (
                  <View
                    key={`page-${pageIndex}`}
                    style={[styles.widgetPage, { width: pageWidth }]}
                  >
                    {pair.map((w) => {
                      const formatted = formatMoneyMinor(
                        w.amountMinor,
                        state.currencySymbol,
                        state.amountDisplayFormat,
                      );
                      return (
                        <View
                          key={w.id}
                          style={[styles.widget, { width: widgetWidth }]}
                        >
                          <Text style={styles.widgetLabel} numberOfLines={1}>
                            {w.label}
                          </Text>
                          <Text
                            style={[
                              styles.widgetValue,
                              { color: moneyColor(formatted.colorRole) },
                            ]}
                            numberOfLines={1}
                            adjustsFontSizeToFit
                            minimumFontScale={0.55}
                          >
                            {formatted.text}
                          </Text>
                          <Text style={styles.widgetHint} numberOfLines={1}>
                            {w.hint}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                ))}
              </ScrollView>
              {widgetPages.length > 1 ? (
                <View style={styles.dots}>
                  {widgetPages.map((_, i) => (
                    <View
                      key={`dot-${i}`}
                      style={[
                        styles.dot,
                        i === widgetPage && styles.dotActive,
                      ]}
                    />
                  ))}
                </View>
              ) : null}
            </View>
          ) : null}

          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitle}>Accounts</Text>
          </View>

          {balances.length === 0 ? (
            <EmptyState
              icon="wallet-outline"
              title="Add your first account"
              body="Set opening balances for bank, card, cash, or wallet — then your overview comes alive."
              actionLabel="Add account"
              onAction={() => router.push('/accounts/new')}
            />
          ) : (
            <View style={styles.stack}>
              {balances.map(({ account, balance }) => (
                <AccountCard
                  key={account.id}
                  account={account}
                  balanceMinor={balance}
                  currencySymbol={state.currencySymbol}
                  dateDisplayFormat={state.dateDisplayFormat}
                  amountDisplayFormat={state.amountDisplayFormat}
                  lastTransactionDate={
                    state.lastTxnById.get(account.id) ?? null
                  }
                  variant="home"
                  onPress={() =>
                    router.push(`/accounts/${account.id}/edit` as Href)
                  }
                />
              ))}
            </View>
          )}
        </ScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.88,
  },
  error: {
    fontFamily: fonts.medium,
    fontSize: fontSize.body,
    color: colors.moneyNegative,
    textAlign: 'center',
    marginBottom: space[12],
  },
  retry: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.primaryBright,
  },

  /** Compact period control — grey well (not navy surface). */
  periodField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    minHeight: space[40],
    borderRadius: radii.md,
    backgroundColor: '#2a303c',
    borderWidth: 1.5,
    borderColor: 'rgba(200, 210, 225, 0.18)',
    paddingHorizontal: space[12],
    marginBottom: space[12],
  },
  periodText: {
    flex: 1,
    minWidth: 0,
    fontFamily: fonts.semibold,
    fontSize: fontSize.base,
    color: colors.textPrimary,
  },

  sheetRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheetBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  sheet: {
    backgroundColor: colors.backgroundElevated,
    borderTopLeftRadius: radii.card,
    borderTopRightRadius: radii.card,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    paddingTop: space[16],
    paddingBottom: space[24],
    paddingHorizontal: space[16],
  },
  sheetTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xl,
    color: colors.textPrimary,
    marginBottom: space[12],
  },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[10],
    paddingVertical: space[12],
    paddingHorizontal: space[12],
    borderRadius: radii.md,
    marginBottom: space[4],
  },
  sheetRowSelected: {
    backgroundColor: colors.primarySoft,
  },
  sheetRowText: {
    flex: 1,
    minWidth: 0,
  },
  sheetRowLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.textPrimary,
  },
  sheetRowLabelSelected: {
    color: colors.primaryBright,
  },
  sheetRowHint: {
    marginTop: space[2],
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  checkSpacer: {
    width: 20,
  },

  widgetBlock: {
    marginBottom: space[16],
  },
  widgetPage: {
    flexDirection: 'row',
    gap: WIDGET_GAP,
  },
  /** Compact summary tile — 2 fit on one swipe page. */
  widget: {
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    paddingVertical: space[10],
    paddingHorizontal: space[10],
    minHeight: space[72],
    justifyContent: 'center',
  },
  widgetLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  widgetValue: {
    marginTop: space[4],
    fontFamily: fonts.extrabold,
    fontSize: fontSize.xl,
    letterSpacing: -0.4,
  },
  widgetHint: {
    marginTop: space[2],
    fontFamily: fonts.regular,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: space[6],
    marginTop: space[10],
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.strokeStrong,
  },
  dotActive: {
    width: 14,
    backgroundColor: colors.primaryBright,
  },

  sectionHead: {
    alignItems: 'center',
    marginBottom: space[10],
  },
  sectionTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.lg,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  stack: {
    gap: space[6],
  },
});
