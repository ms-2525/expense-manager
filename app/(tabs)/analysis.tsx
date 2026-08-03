/**
 * Analysis tab — overview only.
 * Reports / account matrix: real stack routes (`stackMotion.push`).
 */

import { useRouter } from 'expo-router';
import { useCallback } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { AnalysisChrome } from '@/ui/analysis/AnalysisChrome';
import { AnalysisOverview } from '@/ui/analysis/AnalysisOverview';
import { AnalysisReportGallery } from '@/ui/analysis/AnalysisReportGallery';
import {
  analysisAccountHref,
  analysisReportHref,
  scopeFromAnalysisState,
} from '@/ui/analysis/analysisRoutes';
import type { AnalysisReportId } from '@/ui/analysis/analysisReports';
import { useAnalysis } from '@/ui/analysis/useAnalysis';
import type { Account } from '@/storage/local';
import { AppHeader } from '@/ui/components/AppHeader';
import { EmptyState } from '@/ui/components/EmptyState';
import { useTabBarScrollPadding } from '@/ui/components/FloatingTabBar';
import { Screen } from '@/ui/components/Screen';
import { colors } from '@/ui/theme/tokens';

export default function AnalysisTabScreen() {
  const tabBarScrollPad = useTabBarScrollPadding();
  const router = useRouter();
  const analysis = useAnalysis({ mode: 'overview' });
  const { state, data } = analysis;

  const openReport = useCallback(
    (reportId: AnalysisReportId) => {
      router.push(
        analysisReportHref(reportId, scopeFromAnalysisState(state)),
      );
    },
    [router, state],
  );

  const openAccountCats = useCallback(
    (account: Account) => {
      router.push(
        analysisAccountHref(
          account.id,
          account.name,
          scopeFromAnalysisState(state),
          'overview',
        ),
      );
    },
    [router, state],
  );

  const accountNames = ['All accounts', ...data.accounts.map((a) => a.name)];
  const period0 = data.window.periods[0];

  if (data.loading) {
    return (
      <Screen edges={['top', 'left', 'right']}>
        <AppHeader title="Analysis" />
        <View style={localStyles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </Screen>
    );
  }

  if (data.error && !data.accounts.length) {
    return (
      <Screen edges={['top', 'left', 'right']}>
        <AppHeader title="Analysis" />
        <View style={localStyles.centered}>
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
    <Screen edges={['top', 'left', 'right']}>
      <AppHeader title="Analysis" />
      <AnalysisChrome
        grain={state.grain}
        accountName={state.accountName}
        accountNames={accountNames}
        flow={state.flow}
        showFlow={false}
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
        style={localStyles.flex}
        contentContainerStyle={{ paddingBottom: tabBarScrollPad }}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
        removeClippedSubviews={false}
        keyboardShouldPersistTaps="handled"
      >
        <AnalysisOverview
          overviewTotals={analysis.overviewTotals}
          accountTotals={analysis.accountTotals}
          topCategories={analysis.topCategories}
          topChanges={analysis.topChanges}
          typeFilter={state.typeFilter}
          setTypeFilter={analysis.setTypeFilter}
          currencySymbol={data.currencySymbol}
          amountDisplayFormat={data.amountDisplayFormat}
          periodLabel={period0?.label ?? ''}
          periodRange={period0?.range ?? ''}
          accountName={state.accountName}
          rankingFlow={analysis.rankingFlow}
          openAccountCats={openAccountCats}
        />
        <AnalysisReportGallery openReport={openReport} />
      </ScrollView>
    </Screen>
  );
}

const localStyles = StyleSheet.create({
  flex: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
