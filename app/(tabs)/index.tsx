import { Ionicons } from '@expo/vector-icons';
import { useRouter, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import { type HomePeriodKey } from '@/domain/dates';
import {
  emptyLedgerPeriodTotals,
  formatMoneyMinor,
} from '@/domain/money';
import { AccountCard } from '@/ui/components/AccountCard';
import {
  AppHeader,
  HeaderIconButton,
} from '@/ui/components/AppHeader';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { EmptyState } from '@/ui/components/EmptyState';
import { useTabBarScrollPadding } from '@/ui/components/FloatingTabBar';
import { MotionView } from '@/ui/motion';
import { Screen } from '@/ui/components/Screen';
import {
  HOME_PERIOD_OPTIONS,
  moneyColor,
  periodDisplayLabel,
  useHomeOverview,
} from '@/ui/hooks/useHomeOverview';
import { moneyColorRoleForMinor } from '@/ui/presentation';
import {
  HOME_SCREEN_PAD,
  HOME_WIDGET_GAP,
  homeScreenStyles as styles,
} from '@/ui/screens/homeScreenStyles';
import {
  colors,
  iconSize,
} from '@/ui/theme/tokens';

const WIDGET_GAP = HOME_WIDGET_GAP;
const SCREEN_PAD = HOME_SCREEN_PAD;

export default function HomeScreen() {
  const tabBarScrollPad = useTabBarScrollPadding();
  const router = useRouter();
  const { width: windowWidth } = useWindowDimensions();
  const pageWidth = windowWidth - SCREEN_PAD * 2;
  const widgetWidth = (pageWidth - WIDGET_GAP) / 2;

  const [period, setPeriod] = useState<HomePeriodKey>('month');
  const [periodOpen, setPeriodOpen] = useState(false);
  const [widgetPage, setWidgetPage] = useState(0);

  const {
    balances,
    periodStatsByAccountId,
    widgets,
    lastTxnById,
    currencySymbol,
    dateDisplayFormat,
    amountDisplayFormat,
    loading,
    error,
    reload,
  } = useHomeOverview(period);

  const widgetPages = useMemo(() => {
    const pages: (typeof widgets)[] = [];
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

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : error ? (
        <View style={styles.centered}>
          <Text style={styles.error}>{error}</Text>
          <AppPressable onPress={() => void reload()}>
            <Text style={styles.retry}>Try again</Text>
          </AppPressable>
        </View>
      ) : (
        <ScrollView
          style={styles.flex}
          contentContainerStyle={{ paddingBottom: tabBarScrollPad }}
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled
          removeClippedSubviews={false}
        >
          {/* Period dropdown — border on View (Android-safe). */}
          <AppPressable
            accessibilityRole="button"
            accessibilityLabel={`Period: ${periodDisplayLabel(period)}`}
            accessibilityState={{ expanded: periodOpen }}
            onPress={() => setPeriodOpen(true)}
            style={({ pressed }) => pressed && styles.pressed}
          >
            <View style={styles.periodField}>
              <Ionicons
                name="calendar-outline"
                size={iconSize.calendar}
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
          </AppPressable>

          <CenteredOverlay
            visible={periodOpen}
            onDismiss={() => setPeriodOpen(false)}
            bodyStyle={styles.sheet}
          >
            <Text style={styles.sheetTitle}>Period</Text>
            {HOME_PERIOD_OPTIONS.map((opt) => {
              const selected = period === opt.key;
              return (
                <AppPressable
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
                </AppPressable>
              );
            })}
            <AppPressable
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
            </AppPressable>
          </CenteredOverlay>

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
                        currencySymbol,
                        amountDisplayFormat,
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
                              { color: moneyColor(moneyColorRoleForMinor(w.amountMinor)) },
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
              {balances.map(({ account, balance }, index) => {
                const stats =
                  periodStatsByAccountId.get(account.id) ??
                  emptyLedgerPeriodTotals();
                return (
                <MotionView key={account.id} index={index}>
                <AccountCard
                  account={account}
                  balanceMinor={balance}
                  currencySymbol={currencySymbol}
                  dateDisplayFormat={dateDisplayFormat}
                  amountDisplayFormat={amountDisplayFormat}
                  lastTransactionDate={
                    lastTxnById.get(account.id) ?? null
                  }
                  periodStats={{
                    incomeMinor: stats.incomeMinor,
                    incomeCount: stats.incomeCount,
                    expenseMinor: stats.expenseMinor,
                    expenseCount: stats.expenseCount,
                    transferMinor: stats.transferMinor,
                    transferCount: stats.transferCount,
                  }}
                  variant="home"
                  onPress={() =>
                    router.push(
                      `/accounts/${account.id}/ledger` as Href,
                    )
                  }
                />
                </MotionView>
                );
              })}
            </View>
          )}
        </ScrollView>
      )}
    </Screen>
  );
}
