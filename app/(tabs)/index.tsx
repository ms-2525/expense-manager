import { useRouter, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import {
  emptyLedgerPeriodTotals,
  formatMoneyMinor,
} from '@/domain/money';
import { AccountCard } from '@/ui/components/AccountCard';
import {
  AppHeader,
  HeaderIconButton,
} from '@/ui/components/AppHeader';
import { EmptyState } from '@/ui/components/EmptyState';
import { useTabBarScrollPadding } from '@/ui/components/FloatingTabBar';
import { HomePeriodControl } from '@/ui/components/HomePeriodControl';
import { MotionView } from '@/ui/motion';
import { Screen } from '@/ui/components/Screen';
import { SmsHeaderIconButton } from '@/ui/sms/SmsHeaderIconButton';
import {
  moneyColor,
  useHomeOverview,
} from '@/ui/hooks/useHomeOverview';
import { moneyColorRoleForMinor } from '@/ui/presentation';
import {
  HOME_SCREEN_PAD,
  HOME_WIDGET_GAP,
  homeScreenStyles as styles,
} from '@/ui/screens/homeScreenStyles';
import { colors } from '@/ui/theme/tokens';

const WIDGET_GAP = HOME_WIDGET_GAP;
const SCREEN_PAD = HOME_SCREEN_PAD;

export default function HomeScreen() {
  const tabBarScrollPad = useTabBarScrollPadding();
  const router = useRouter();
  const { width: windowWidth } = useWindowDimensions();
  const pageWidth = windowWidth - SCREEN_PAD * 2;
  const widgetWidth = (pageWidth - WIDGET_GAP) / 2;

  const [widgetPage, setWidgetPage] = useState(0);

  const {
    balances,
    periodStatsByAccountId,
    widgets,
    lastTxnById,
    currencySymbol,
    dateDisplayFormat,
    amountDisplayFormat,
    period,
    periodLabel,
    selectMode,
    stepPeriod,
    setCustomRange,
    loading,
    hasLoadedOnce,
    error,
    reload,
  } = useHomeOverview();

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
          <>
            {Platform.OS === 'android' ? (
              <SmsHeaderIconButton
                accessibilityLabel="SMS inbox"
                onPress={() => router.push('/sms-inbox' as Href)}
              />
            ) : null}
            <HeaderIconButton
              icon="add-outline"
              accessibilityLabel="Add transaction"
              onPress={() => router.push('/transactions/new' as Href)}
            />
            <HeaderIconButton
              icon="search-outline"
              accessibilityLabel="Search transactions"
              onPress={() => router.push('/transactions/search' as Href)}
            />
          </>
        }
      />

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : error && !hasLoadedOnce ? (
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
          <HomePeriodControl
            period={period}
            periodLabel={periodLabel}
            dateDisplayFormat={dateDisplayFormat}
            onSelectMode={selectMode}
            onStep={stepPeriod}
            onCustomRange={setCustomRange}
          />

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
                              {
                                color: moneyColor(
                                  moneyColorRoleForMinor(w.amountMinor),
                                ),
                              },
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
