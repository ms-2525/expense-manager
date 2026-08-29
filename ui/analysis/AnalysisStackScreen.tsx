/**
 * Shared chrome + scroll shell for Analysis stack drills
 * (report / account matrix). Route animation: root `stackMotion.push`.
 */

import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { useCallback, useRef, useState, type ReactNode } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { analysisWindowNewestPeriodSpan } from '@/domain/analysis';
import { AnalysisCategoriesReport } from '@/ui/analysis/AnalysisCategoriesReport';
import { AnalysisReportBody } from '@/ui/analysis/AnalysisReportBody';
import { AnalysisScopeChrome } from '@/ui/analysis/AnalysisScopeChrome';
import { AnalysisTransactionSheet } from '@/ui/analysis/AnalysisTransactionSheet';
import { cashbackRatesApplyHref } from '@/ui/analysis/cashbackRatesApplyHref';
import { useHideArchivedAccountsStackHeader } from '@/ui/analysis/HideArchivedAccountsHeaderButton';
import {
  CASHBACK_RATES_DIM_CHIPS,
  isCashbackRatesDimension,
  type CashbackRatesDimension,
} from '@/ui/analysis/cashbackRatesDimension';
import { analysisAccountHref, scopeFromAnalysisState } from '@/ui/analysis/analysisRoutes';
import {
  analysisScopeChromeFlags,
  type AnalysisReportId,
} from '@/ui/analysis/analysisReports';
import { calendarTransactionSheetHost } from '@/ui/analysis/calendarSheetHost';
import type { useAnalysis } from '@/ui/analysis/useAnalysis';
import { useAnalysisTransactionSheet } from '@/ui/analysis/useAnalysisTransactionSheet';
import { FilterChip } from '@/ui/components/FilterChipStrip';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { Screen } from '@/ui/components/Screen';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { useReopenSheetAfterManageGear } from '@/ui/hooks/useReopenSheetAfterManageGear';
import { listRefreshPaint } from '@/ui/presentation/listRefreshPaint';
import type { Account } from '@/storage/local';
import { space, colors, fonts, fontSize } from '@/ui/theme/tokens';

type AnalysisApi = ReturnType<typeof useAnalysis>;

type Props = {
  analysis: AnalysisApi;
  /** Report stack: show report body. Account stack: category matrix. */
  variant: 'report' | 'account-cats';
  reportId?: AnalysisReportId | null;
  /** Card statement doorway: hide period / account chips (scope is locked). */
  lockScope?: boolean;
};

/** Native-stack reports can miss the app-root GH wrap (same class as Modal). */
function AnalysisNativeStackShell({ children }: { children: ReactNode }) {
  return (
    <GestureHandlerRootView style={styles.flex}>
      <Screen edges={['left', 'right', 'bottom']}>{children}</Screen>
    </GestureHandlerRootView>
  );
}

export function AnalysisStackScreen({
  analysis,
  variant,
  reportId,
  lockScope = false,
}: Props) {
  const router = useRouter();
  const { state, data } = analysis;
  const txnSheet = useAnalysisTransactionSheet(analysis, { variant, reportId });

  const [calendarLandscape, setCalendarLandscape] = useState(false);
  const [cashbackDimension, setCashbackDimension] =
    useState<CashbackRatesDimension>('categories');
  const restoreLandscapeRef = useRef(false);
  const { pressSheetGear } = useReopenSheetAfterManageGear(
    txnSheet.reopenSheet,
    txnSheet.closeSheet,
  );
  const openApplyCashback = useCallback(() => {
    const span = analysisWindowNewestPeriodSpan(data.window);
    if (!span) return;
    router.push(
      cashbackRatesApplyHref({
        startIso: span.startIso,
        endIso: span.endIso,
        accountId: state.accountId,
        hideArchived: analysis.hideArchivedAccounts,
        lockAccount: lockScope,
      }),
    );
  }, [
    analysis.hideArchivedAccounts,
    data.window,
    lockScope,
    router,
    state.accountId,
  ]);
  useHideArchivedAccountsStackHeader(
    analysis,
    reportId === 'cashback-rates'
      ? { onApplyCashback: openApplyCashback }
      : undefined,
  );

  useFocusEffect(
    useCallback(() => {
      if (!restoreLandscapeRef.current) return;
      restoreLandscapeRef.current = false;
      setCalendarLandscape(true);
    }, []),
  );

  const openHostedTransaction = useCallback(
    (transactionId: string) => {
      restoreLandscapeRef.current = true;
      pressSheetGear(() => {
        setCalendarLandscape(false);
        router.push(`/transactions/${transactionId}` as Href);
      });
    },
    [pressSheetGear, router],
  );

  const sheetHost = calendarTransactionSheetHost(
    calendarLandscape,
    txnSheet.sheet.visible,
  );

  const openAccount = useCallback(
    (account: Account) => {
      router.push(
        analysisAccountHref(
          account.id,
          account.name,
          scopeFromAnalysisState(state),
          'accounts',
        ),
      );
    },
    [router, state],
  );

  const paint = listRefreshPaint({
    loading: data.loading,
    error: data.error,
    rowCount: data.accounts.length,
  });

  if (paint === 'loading') {
    return (
      <AnalysisNativeStackShell>
        <View style={styles.centered}>
          <LoadingSpinner />
        </View>
      </AnalysisNativeStackShell>
    );
  }

  if (paint === 'error') {
    return (
      <AnalysisNativeStackShell>
        <View style={styles.centered}>
          <LoadErrorState
            title="Could not load analysis data"
            body={data.error ?? 'Could not load analysis data.'}
            onRetry={() => void analysis.reload()}
          />
        </View>
      </AnalysisNativeStackShell>
    );
  }

  const chromeFlags = analysisScopeChromeFlags(variant, reportId, {
    lockScope,
  });
  const showCashbackDimChips = reportId === 'cashback-rates';
  const showScopeChrome = !lockScope || showCashbackDimChips;
  const renderScopeChrome = () => (
    <AnalysisScopeChrome
      analysis={analysis}
      showFlow={chromeFlags.showFlow}
      showCategory={chromeFlags.showCategory}
      showPeriodCount={chromeFlags.showPeriodCount}
      showPeriodField={chromeFlags.showPeriodField}
      showAccount={!lockScope}
      afterChips={
        showCashbackDimChips ? (
          <>
            {CASHBACK_RATES_DIM_CHIPS.map((chip) => (
              <FilterChip
                key={chip.key}
                chip={chip}
                selected={cashbackDimension === chip.key}
                onPress={() => {
                  if (isCashbackRatesDimension(chip.key)) {
                    setCashbackDimension(chip.key);
                  }
                }}
              />
            ))}
          </>
        ) : undefined
      }
    />
  );

  return (
    <AnalysisNativeStackShell>
      {lockScope && !showScopeChrome ? (
        data.error ? (
          <Text style={styles.lockedError}>{data.error}</Text>
        ) : null
      ) : (
        renderScopeChrome()
      )}

      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scrollPad}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
        removeClippedSubviews={false}
        keyboardShouldPersistTaps="handled"
      >
        {variant === 'account-cats' ? (
          <AnalysisCategoriesReport
            analysis={analysis}
            onCellPress={txnSheet.openCell}
          />
        ) : reportId ? (
          <AnalysisReportBody
            reportId={reportId}
            analysis={analysis}
            onOpenAccount={openAccount}
            onOpenTransaction={txnSheet.openTransaction}
            onCellPress={txnSheet.openCell}
            onCashbackRatePress={txnSheet.openCashbackRate}
            onDayPress={txnSheet.openCalendarDay}
            cashbackRatesDimension={cashbackDimension}
            onCalendarSummaryPress={txnSheet.openCalendarSummary}
            calendarScopeChrome={
              reportId === 'cashflow' ? renderScopeChrome() : undefined
            }
            calendarLandscape={calendarLandscape}
            onCalendarLandscapeChange={setCalendarLandscape}
            calendarLandscapePanel={
              sheetHost === 'hosted' ? (
                <AnalysisTransactionSheet
                  hosted
                  visible
                  title={txnSheet.sheet.title}
                  titleDateIso={txnSheet.sheet.titleDateIso}
                  subtitle={txnSheet.sheet.subtitle}
                  currencySymbol={data.currencySymbol}
                  amountDisplayFormat={data.amountDisplayFormat}
                  dateDisplayFormat={data.dateDisplayFormat}
                  transactions={txnSheet.sheet.transactions}
                  accountFilterId={state.accountId}
                  onClose={txnSheet.closeSheet}
                  onReopen={txnSheet.reopenSheet}
                  onPressTransaction={openHostedTransaction}
                />
              ) : undefined
            }
            onCalendarLandscapePanelDismiss={txnSheet.closeSheet}
          />
        ) : null}
      </ScrollView>

      <AnalysisTransactionSheet
        visible={sheetHost === 'modal'}
        title={txnSheet.sheet.title}
        titleDateIso={txnSheet.sheet.titleDateIso}
        subtitle={txnSheet.sheet.subtitle}
        currencySymbol={data.currencySymbol}
        amountDisplayFormat={data.amountDisplayFormat}
        dateDisplayFormat={data.dateDisplayFormat}
        transactions={txnSheet.sheet.transactions}
        accountFilterId={state.accountId}
        onClose={txnSheet.closeSheet}
        onReopen={txnSheet.reopenSheet}
        onPressTransaction={txnSheet.openTransaction}
      />
    </AnalysisNativeStackShell>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scrollPad: { paddingBottom: space[24] },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  lockedError: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
    marginBottom: space[8],
  },
});
