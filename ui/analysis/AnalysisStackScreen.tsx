/**
 * Shared chrome + scroll shell for Analysis stack drills
 * (report / account matrix). Route animation: root `stackMotion.push`.
 */

import { useRouter, type Href } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { lineTouchesAccount, type AnalysisLine } from '@/domain/analysis';
import { AnalysisChrome } from '@/ui/analysis/AnalysisChrome';
import { AnalysisReportBody } from '@/ui/analysis/AnalysisReportBody';
import { AnalysisTransactionSheet } from '@/ui/analysis/AnalysisTransactionSheet';
import {
  analysisAccountHref,
  scopeFromAnalysisState,
} from '@/ui/analysis/analysisRoutes';
import {
  analysisReportShowsFlow,
  type AnalysisReportId,
} from '@/ui/analysis/analysisReports';
import type { useAnalysis } from '@/ui/analysis/useAnalysis';
import { AnalysisMatrix } from '@/ui/analysis/AnalysisMatrix';
import { EmptyState } from '@/ui/components/EmptyState';
import { Screen } from '@/ui/components/Screen';
import type { Account } from '@/storage/local';
import { colors } from '@/ui/theme/tokens';

type AnalysisApi = ReturnType<typeof useAnalysis>;

type Props = {
  analysis: AnalysisApi;
  /** Report stack: show report body. Account stack: category matrix. */
  variant: 'report' | 'account-cats';
  reportId?: AnalysisReportId | null;
};

export function AnalysisStackScreen({
  analysis,
  variant,
  reportId,
}: Props) {
  const router = useRouter();
  const { state, data, scopedLines } = analysis;

  const [sheetVisible, setSheetVisible] = useState(false);
  const [sheetTitle, setSheetTitle] = useState('');
  const [sheetSubtitle, setSheetSubtitle] = useState('');
  const [sheetTxns, setSheetTxns] = useState<AnalysisLine[]>([]);

  const openSheet = useCallback(
    (title: string, subtitle: string, matchingLines: readonly AnalysisLine[]) => {
      setSheetTitle(title);
      setSheetSubtitle(subtitle);
      setSheetTxns(matchingLines.slice(0, 40));
      setSheetVisible(true);
    },
    [],
  );

  const openTransaction = useCallback(
    (transactionId: string) => {
      router.push(`/transactions/${transactionId}` as Href);
    },
    [router],
  );

  const handleCellPress = useCallback(
    (cat: string, sub: string | null, periodLabel: string) => {
      const periodData = data.window.periods.find((p) => p.label === periodLabel);
      if (!periodData) return;
      const source =
        variant === 'account-cats' && state.focusAccountId
          ? data.lines.filter((l) =>
              lineTouchesAccount(l, state.focusAccountId!),
            )
          : scopedLines;
      const matching = source.filter(
        (l) =>
          l.type === state.flow &&
          l.categoryName === cat &&
          (sub ? l.subcategoryName === sub : true) &&
          l.transactionDate >= periodData.startIso &&
          l.transactionDate <= periodData.endIso,
      );
      const scopeName =
        variant === 'account-cats' && state.focusAccountName
          ? state.focusAccountName
          : state.accountName;
      openSheet(
        `${cat}${sub ? ` · ${sub}` : ''}`,
        `${state.flow} · ${periodLabel} · ${scopeName}`,
        matching,
      );
    },
    [data.window, data.lines, scopedLines, state, openSheet, variant],
  );

  const handleDayPress = useCallback(
    (day: number) => {
      const iso = `${String(state.calYear).padStart(4, '0')}-${String(state.calMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dayLines = analysis.calendarLines.filter(
        (l) => l.transactionDate === iso,
      );
      const monthLabel = `${state.calYear}-${String(state.calMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const catHint =
        state.matrixCategoryId == null
          ? 'E / I / T for this day'
          : 'Filtered category · this day';
      openSheet(monthLabel, catHint, dayLines);
    },
    [
      analysis.calendarLines,
      state.calYear,
      state.calMonth,
      state.matrixCategoryId,
      openSheet,
    ],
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

  const accountNames = ['All accounts', ...data.accounts.map((a) => a.name)];
  const showFlow =
    (variant === 'report' &&
      reportId != null &&
      analysisReportShowsFlow(reportId)) ||
    variant === 'account-cats';
  const period0 = data.window.periods[0];

  if (data.loading) {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </Screen>
    );
  }

  if (data.error && !data.accounts.length) {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={styles.centered}>
          <EmptyState
            icon="alert-circle-outline"
            title="Could not load analysis data"
            body={data.error}
            actionLabel="Try again"
            onAction={() => void analysis.reload()}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['left', 'right', 'bottom']}>
      <AnalysisChrome
        grain={state.grain}
        accountName={state.accountName}
        accountNames={accountNames}
        flow={state.flow}
        showFlow={showFlow}
        newestPeriodLabel={period0?.label ?? '—'}
        windowRangeLabel={analysis.windowRangeLabel}
        periodOffset={state.periodOffset}
        canStepBack={analysis.canStepPeriodBack}
        canStepForward={analysis.canStepPeriodForward}
        onGrainChange={analysis.setGrain}
        onAccountChange={(name) => analysis.setAccount(name, data.accounts)}
        onFlowChange={analysis.setFlow}
        onStepPeriod={analysis.stepPeriodOffset}
        onResetPeriod={analysis.resetPeriodOffset}
      />

      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scrollPad}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
        removeClippedSubviews={false}
        keyboardShouldPersistTaps="handled"
      >
        {variant === 'account-cats' ? (
          <AnalysisMatrix
            matrix={analysis.matrix}
            window={data.window}
            currencySymbol={data.currencySymbol}
            amountDisplayFormat={data.amountDisplayFormat}
            flow={state.flow}
            periodCount={state.periodCount}
            onPeriodCountChange={analysis.setPeriodCount}
            categoryOptions={analysis.categoryFilterOptions}
            matrixCategoryId={state.matrixCategoryId}
            onMatrixCategoryChange={analysis.setMatrixCategoryId}
            onCellPress={handleCellPress}
          />
        ) : reportId ? (
          <AnalysisReportBody
            reportId={reportId}
            analysis={analysis}
            onOpenAccount={openAccount}
            onOpenTransaction={openTransaction}
            onCellPress={handleCellPress}
            onDayPress={handleDayPress}
          />
        ) : null}
      </ScrollView>

      <AnalysisTransactionSheet
        visible={sheetVisible}
        title={sheetTitle}
        subtitle={sheetSubtitle}
        currencySymbol={data.currencySymbol}
        amountDisplayFormat={data.amountDisplayFormat}
        transactions={sheetTxns}
        onClose={() => setSheetVisible(false)}
        onPressTransaction={openTransaction}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scrollPad: { paddingBottom: 24 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
