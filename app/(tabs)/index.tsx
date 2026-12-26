import { useRouter, type Href } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Platform,
  ScrollView,
  Text,
  View,
} from 'react-native';

import {
  ACCOUNT_TYPE_FILTER_ALL,
  AccountTypeFilterChips,
  AccountTypeGroupSection,
  buildAccountTypeFilterChips,
  filterAccountTypeGroups,
} from '@/ui/accounts/AccountTypeGroupingChrome';
import { AccountCard } from '@/ui/components/AccountCard';
import { CollapsedArchiveSection } from '@/ui/components/CollapsedArchiveSection';
import { accountCardsHref } from '@/ui/navigation/accountRoutes';
import {
  AppHeader,
  HeaderIconButton,
} from '@/ui/components/AppHeader';
import { tabBarAccent } from '@/ui/components/tabBarPaint';
import { EmptyState } from '@/ui/components/EmptyState';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { useTabBarScrollPadding } from '@/ui/components/FloatingTabBar';
import { HomeBalancesSummary } from '@/ui/components/HomeBalancesSummary';
import { HomePeriodControl } from '@/ui/components/HomePeriodControl';
import { HomePeriodFlowWidget } from '@/ui/components/HomePeriodFlowWidget';
import { MotionView, SwapFadeView } from '@/ui/motion';
import { Screen } from '@/ui/components/Screen';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { SmsHeaderIconButton } from '@/ui/sms/SmsHeaderIconButton';
import { useHomeOverview } from '@/ui/hooks/useHomeOverview';
import { RecurringCatchUpHeaderButton } from '@/ui/recurring/RecurringCatchUpHeaderButton';
import { usePendingCatchUpCount } from '@/ui/recurring/usePendingCatchUpCount';
import { homeScreenStyles as styles } from '@/ui/screens/homeScreenStyles';
import { colors } from '@/ui/theme/tokens';

export default function HomeScreen() {
  const tabBarScrollPad = useTabBarScrollPadding();
  const router = useRouter();
  const pendingCatchUp = usePendingCatchUpCount();
  /**
   * Page width must match the horizontal ScrollView viewport exactly
   * (Screen pad + safe area) so pages do not bleed into each other.
   */
  const [pageWidth, setPageWidth] = useState(0);
  const [widgetPage, setWidgetPage] = useState(0);
  const [typeFilter, setTypeFilter] = useState(ACCOUNT_TYPE_FILTER_ALL);
  /** Collapsed type keys when grouping is on. */
  const [collapsedTypeKeys, setCollapsedTypeKeys] = useState(
    () => new Set<string>(),
  );
  const [archiveOpen, setArchiveOpen] = useState(false);

  const {
    balances,
    archivedBalances,
    balanceGroups,
    groupAccountsByType,
    periodStatsByAccountId,
    emptyStats,
    summaryPages,
    periodFlowTotals,
    periodKey,
    lastTxnById,
    lastTxnReconciledById,
    cardWarningByAccountId,
    currencySymbol,
    dateDisplayFormat,
    amountDisplayFormat,
    period,
    periodLabel,
    selectMode,
    stepPeriod,
    setCustomRange,
    dataBounds,
    canStepBack,
    canStepForward,
    loading,
    hasLoadedOnce,
    error,
    reload,
  } = useHomeOverview();

  useEffect(() => {
    if (!groupAccountsByType) {
      setTypeFilter(ACCOUNT_TYPE_FILTER_ALL);
      setCollapsedTypeKeys(new Set());
      return;
    }
    if (
      typeFilter !== ACCOUNT_TYPE_FILTER_ALL &&
      !balanceGroups.some((g) => g.key === typeFilter)
    ) {
      setTypeFilter(ACCOUNT_TYPE_FILTER_ALL);
    }
  }, [groupAccountsByType, balanceGroups, typeFilter]);

  const typeFilterChips = useMemo(
    () => buildAccountTypeFilterChips(balanceGroups, balances.length),
    [balanceGroups, balances.length],
  );

  const showTypeFilterChips =
    groupAccountsByType &&
    balances.length > 0 &&
    balanceGroups.length > 0;

  const visibleBalanceGroups = useMemo(
    () => filterAccountTypeGroups(balanceGroups, typeFilter),
    [balanceGroups, typeFilter],
  );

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

  const cardsPressForAccount = useCallback(
    (account: { id: string; isCreditCard: boolean }) =>
      account.isCreditCard
        ? () => router.push(accountCardsHref(account.id))
        : undefined,
    [router],
  );

  return (
    <Screen edges={['top', 'left', 'right']}>
      <AppHeader
        title="Overview"
        titleColor={tabBarAccent('index')}
        right={
          <>
            {Platform.OS === 'android' ? (
              <SmsHeaderIconButton
                accessibilityLabel="SMS inbox"
                onPress={() => router.push('/sms-inbox' as Href)}
              />
            ) : null}
            {pendingCatchUp.count > 0 ? (
              <RecurringCatchUpHeaderButton
                pendingCount={pendingCatchUp.count}
                onPress={() => router.push('/recurring-catch-up' as Href)}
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
          <LoadingSpinner />
        </View>
      ) : error && !hasLoadedOnce ? (
        <View style={styles.centered}>
          <LoadErrorState
            title="Could not load Home"
            body={error}
            onRetry={() => void reload()}
          />
        </View>
      ) : (
        <ScrollView
          style={styles.flex}
          contentContainerStyle={{ paddingBottom: tabBarScrollPad }}
          showsVerticalScrollIndicator={false}
          overScrollMode="never"
          nestedScrollEnabled
          removeClippedSubviews={false}
        >
          <HomePeriodControl
            period={period}
            periodLabel={periodLabel}
            dateDisplayFormat={dateDisplayFormat}
            dataBounds={dataBounds}
            canStepBack={canStepBack}
            canStepForward={canStepForward}
            onSelectMode={selectMode}
            onStep={stepPeriod}
            onCustomRange={setCustomRange}
          />

          {/* Summary — one full-width card per page (balances · period flow). */}
          {balances.length > 0 ? (
            <View style={styles.widgetBlock}>
              <ScrollView
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                overScrollMode="never"
                decelerationRate="fast"
                nestedScrollEnabled
                style={styles.widgetPager}
                onLayout={(e) => {
                  const w = e.nativeEvent.layout.width;
                  if (w > 0 && Math.abs(w - pageWidth) > 0.5) {
                    setPageWidth(w);
                  }
                }}
                onMomentumScrollEnd={(e) => {
                  if (pageWidth <= 0) return;
                  const x = e.nativeEvent.contentOffset.x;
                  const page = Math.round(x / pageWidth);
                  setWidgetPage(
                    Math.max(0, Math.min(page, summaryPages.length - 1)),
                  );
                }}
              >
                {pageWidth > 0
                  ? summaryPages.map((page) => (
                      <View
                        key={page.id}
                        style={[styles.widgetPage, { width: pageWidth }]}
                      >
                        <SwapFadeView swapKey={periodKey}>
                          {/* Widget 2 — period flow; widget 1 uses HomeBalancesSummary below */}
                          {page.id === 'period-flow' ? (
                            <HomePeriodFlowWidget
                              totals={periodFlowTotals}
                              currencySymbol={currencySymbol}
                              amountDisplayFormat={amountDisplayFormat}
                            />
                          ) : (
                            <HomeBalancesSummary
                              stats={page.stats}
                              currencySymbol={currencySymbol}
                              amountDisplayFormat={amountDisplayFormat}
                            />
                          )}
                        </SwapFadeView>
                      </View>
                    ))
                  : null}
              </ScrollView>
              {summaryPages.length > 1 ? (
                <View style={styles.dots}>
                  {summaryPages.map((page, i) => (
                    <View
                      key={page.id}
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

          <View
            style={[
              styles.sectionHead,
              showTypeFilterChips && styles.sectionHeadWithChips,
            ]}
          >
            <Text
              style={[
                styles.sectionTitle,
                showTypeFilterChips && styles.sectionTitleInline,
              ]}
              accessibilityRole="header"
            >
              {showTypeFilterChips ? 'Accounts:' : 'Accounts'}
            </Text>
            {showTypeFilterChips ? (
              <AccountTypeFilterChips
                chips={typeFilterChips}
                selectedKey={typeFilter}
                onSelect={onSelectTypeFilter}
                fill
              />
            ) : null}
          </View>

          {balances.length === 0 && archivedBalances.length === 0 ? (
            <EmptyState
              icon="wallet-outline"
              title="Add your first account"
              body="Set opening balances for bank, card, cash, or wallet — then your overview comes alive."
              actionLabel="Add account"
              onAction={() => router.push('/accounts/new')}
            />
          ) : balances.length > 0 ? (
            // One section fade — not staggered per-card (multi-row enter feels laggy).
            <MotionView>
              <SwapFadeView swapKey={`${typeFilter}|${groupAccountsByType}`}>
              {groupAccountsByType && balanceGroups.length > 0 ? (
                <View>
                  {visibleBalanceGroups.map((group) => {
                    const sumMinor = group.items.reduce(
                      (acc, row) => acc + row.balance,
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
                        onToggleCollapse={() =>
                          toggleTypeCollapsed(group.key)
                        }
                      >
                        <View style={styles.stack}>
                          {group.items.map(({ account, balance }) => {
                            const stats =
                              periodStatsByAccountId.get(account.id) ??
                              emptyStats;
                            return (
                              <AccountCard
                                key={account.id}
                                account={account}
                                balanceMinor={balance}
                                currencySymbol={currencySymbol}
                                dateDisplayFormat={dateDisplayFormat}
                                amountDisplayFormat={amountDisplayFormat}
                                lastTransactionDate={
                                  lastTxnById.get(account.id) ?? null
                                }
                                lastTransactionReconciled={
                                  lastTxnReconciledById.get(account.id) === true
                                }
                                periodStats={stats}
                                variant="home"
                                showType={false}
                                onPress={() =>
                                  router.push(
                                    `/accounts/${account.id}/ledger` as Href,
                                  )
                                }
                                onCardsPress={cardsPressForAccount(account)}
                                cardWarning={
                                  cardWarningByAccountId.get(account.id) ?? null
                                }
                              />
                            );
                          })}
                        </View>
                      </AccountTypeGroupSection>
                    );
                  })}
                </View>
              ) : (
                <View style={styles.stack}>
                  {balances.map(({ account, balance }) => {
                    const stats =
                      periodStatsByAccountId.get(account.id) ?? emptyStats;
                    return (
                      <AccountCard
                        key={account.id}
                        account={account}
                        balanceMinor={balance}
                        currencySymbol={currencySymbol}
                        dateDisplayFormat={dateDisplayFormat}
                        amountDisplayFormat={amountDisplayFormat}
                        lastTransactionDate={
                          lastTxnById.get(account.id) ?? null
                        }
                        lastTransactionReconciled={
                          lastTxnReconciledById.get(account.id) === true
                        }
                        periodStats={stats}
                        variant="home"
                        onPress={() =>
                          router.push(
                            `/accounts/${account.id}/ledger` as Href,
                          )
                        }
                        onCardsPress={cardsPressForAccount(account)}
                        cardWarning={
                          cardWarningByAccountId.get(account.id) ?? null
                        }
                      />
                    );
                  })}
                </View>
              )}
              </SwapFadeView>
            </MotionView>
          ) : null}

          <CollapsedArchiveSection
            count={archivedBalances.length}
            open={archiveOpen}
            onToggle={() => setArchiveOpen((o) => !o)}
          >
            <View style={styles.stack}>
              {archivedBalances.map(({ account, balance }) => {
                const stats =
                  periodStatsByAccountId.get(account.id) ?? emptyStats;
                return (
                  <View key={account.id} style={styles.archivedCard}>
                    <AccountCard
                      account={account}
                      balanceMinor={balance}
                      currencySymbol={currencySymbol}
                      dateDisplayFormat={dateDisplayFormat}
                      amountDisplayFormat={amountDisplayFormat}
                      lastTransactionDate={
                        lastTxnById.get(account.id) ?? null
                      }
                      lastTransactionReconciled={
                        lastTxnReconciledById.get(account.id) === true
                      }
                      periodStats={stats}
                      variant="home"
                      onPress={() =>
                        router.push(
                          `/accounts/${account.id}/ledger` as Href,
                        )
                      }
                      onCardsPress={cardsPressForAccount(account)}
                      cardWarning={
                        cardWarningByAccountId.get(account.id) ?? null
                      }
                    />
                  </View>
                );
              })}
            </View>
          </CollapsedArchiveSection>
        </ScrollView>
      )}
    </Screen>
  );
}
