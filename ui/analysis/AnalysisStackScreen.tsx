/**
 * Shared chrome + scroll shell for Analysis stack drills
 * (report / account matrix). Route animation: root `stackMotion.push`.
 */

import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { AnalysisCategoriesReport } from '@/ui/analysis/AnalysisCategoriesReport';
import { AnalysisReportBody } from '@/ui/analysis/AnalysisReportBody';
import { AnalysisScopeChrome } from '@/ui/analysis/AnalysisScopeChrome';
import { AnalysisTransactionSheet } from '@/ui/analysis/AnalysisTransactionSheet';
import { useHideArchivedAccountsStackHeader } from '@/ui/analysis/HideArchivedAccountsHeaderButton';
import {
  analysisAccountHref,
  scopeFromAnalysisState,
} from '@/ui/analysis/analysisRoutes';
import {
  analysisScopeChromeFlags,
  type AnalysisReportId,
} from '@/ui/analysis/analysisReports';
import { calendarTransactionSheetHost } from '@/ui/analysis/calendarSheetHost';
import type { useAnalysis } from '@/ui/analysis/useAnalysis';
import { useAnalysisTransactionSheet } from '@/ui/analysis/useAnalysisTransactionSheet';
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
  const restoreLandscapeRef = useRef(false);
  const { pressSheetGear } = useReopenSheetAfterManageGear(
    txnSheet.reopenSheet,
    txnSheet.closeSheet,
  );
  useHideArchivedAccountsStackHeader(analysis);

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
            title="Could not load analysis data"
            body={data.error ?? 'Could not load analysis data.'}
            onRetry={() => void analysis.reload()}
          />
        </View>
      </Screen>
    );
  }

  const chromeFlags = analysisScopeChromeFlags(variant, reportId, {
    lockScope,
  });
  const renderScopeChrome = () => (
    <AnalysisScopeChrome
      analysis={analysis}
      showFlow={chromeFlags.showFlow}
      showCategory={chromeFlags.showCategory}
      showPeriodCount={chromeFlags.showPeriodCount}
      showPeriodField={chromeFlags.showPeriodField}
    />
  );

  return (
    <Screen edges={['left', 'right', 'bottom']}>
      {lockScope ? (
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
    </Screen>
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
