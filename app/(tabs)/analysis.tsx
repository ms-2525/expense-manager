/**
 * Analysis tab — hub Variant A.
 * Top categories (expandable) + report gallery; reports stay stack routes.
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
  analysisAllCategoriesHref,
  analysisReportHref,
  scopeFromAnalysisState,
} from '@/ui/analysis/analysisRoutes';
import type { AnalysisReportId } from '@/ui/analysis/analysisReports';
import { useAnalysis } from '@/ui/analysis/useAnalysis';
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

  const openAllCategories = useCallback(() => {
    router.push(analysisAllCategoriesHref(scopeFromAnalysisState(state)));
  }, [router, state]);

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
        showFlow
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
          categories={analysis.hubCategories}
          flow={state.flow}
          currencySymbol={data.currencySymbol}
          amountDisplayFormat={data.amountDisplayFormat}
          periodLabel={period0?.label ?? ''}
          periodRange={period0?.range ?? ''}
          onViewAllCategories={openAllCategories}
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
