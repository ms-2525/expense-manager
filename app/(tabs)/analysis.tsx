/**
 * Analysis tab — hub Variant A.
 * Top categories (expandable) + report gallery; reports stay stack routes.
 */

import { useRouter } from 'expo-router';
import { useCallback } from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { AnalysisOverview } from '@/ui/analysis/AnalysisOverview';
import { AnalysisReportGallery } from '@/ui/analysis/AnalysisReportGallery';
import { AnalysisScopeChrome } from '@/ui/analysis/AnalysisScopeChrome';
import { AnalysisTransactionSheet } from '@/ui/analysis/AnalysisTransactionSheet';
import {
  analysisAllCategoriesHref,
  analysisReportHref,
  scopeFromAnalysisState,
} from '@/ui/analysis/analysisRoutes';
import {
  analysisScopeChromeFlags,
  type AnalysisReportId,
} from '@/ui/analysis/analysisReports';
import { useAnalysis } from '@/ui/analysis/useAnalysis';
import { useAnalysisTransactionSheet } from '@/ui/analysis/useAnalysisTransactionSheet';
import { BUDGET_PATH, BudgetPill } from '@/features/budget';
import { AppHeader } from '@/ui/components/AppHeader';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { useTabBarScrollPadding } from '@/ui/components/FloatingTabBar';
import { Screen } from '@/ui/components/Screen';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { colors } from '@/ui/theme/tokens';

export default function AnalysisTabScreen() {
  const tabBarScrollPad = useTabBarScrollPadding();
  const router = useRouter();
  const analysis = useAnalysis({ mode: 'overview' });
  const { state, data } = analysis;
  const period0 = data.window.periods[0];
  const hubSheet = useAnalysisTransactionSheet(analysis);

  const openReport = useCallback(
    (reportId: AnalysisReportId) => {
      const scope = scopeFromAnalysisState(state);
      router.push(
        analysisReportHref(
          reportId,
          reportId === 'investments'
            ? { ...scope, flow: 'investment' }
            : scope,
        ),
      );
    },
    [router, state],
  );

  const openAllCategories = useCallback(() => {
    router.push(analysisAllCategoriesHref(scopeFromAnalysisState(state)));
  }, [router, state]);

  if (data.loading) {
    return (
      <Screen edges={['top', 'left', 'right']}>
        <AppHeader
          title="Analysis"
          right={
            <BudgetPill onPress={() => router.push(BUDGET_PATH)} />
          }
        />
        <View style={localStyles.centered}>
          <LoadingSpinner />
        </View>
      </Screen>
    );
  }

  if (data.error && !data.accounts.length) {
    return (
      <Screen edges={['top', 'left', 'right']}>
        <AppHeader
          title="Analysis"
          right={
            <BudgetPill onPress={() => router.push(BUDGET_PATH)} />
          }
        />
        <View style={localStyles.centered}>
          <LoadErrorState
            title="Could not load analysis data"
            body={data.error}
            onRetry={() => void analysis.reload()}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'left', 'right']}>
      <AppHeader
        title="Analysis"
        right={<BudgetPill onPress={() => router.push(BUDGET_PATH)} />}
      />
      <AnalysisScopeChrome
        analysis={analysis}
        {...analysisScopeChromeFlags('hub')}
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
          onCategoryPress={hubSheet.openCategory}
          onSubcategoryPress={hubSheet.openSubcategory}
        />
        <AnalysisReportGallery openReport={openReport} />
      </ScrollView>

      <AnalysisTransactionSheet
        visible={hubSheet.sheet.visible}
        title={hubSheet.sheet.title}
        subtitle={hubSheet.sheet.subtitle}
        currencySymbol={hubSheet.currencySymbol}
        amountDisplayFormat={hubSheet.amountDisplayFormat}
        dateDisplayFormat={hubSheet.dateDisplayFormat}
        transactions={hubSheet.sheet.transactions}
        onClose={hubSheet.closeSheet}
        onReopen={hubSheet.reopenSheet}
        onPressTransaction={hubSheet.openTransaction}
      />
    </Screen>
  );
}

const localStyles = StyleSheet.create({
  flex: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
