/**
 * Analysis hub “View all categories” — full sorted expandable list for this period.
 * Same data shape as hub top cats; not the multi-period Categories matrix report.
 */

import { useLocalSearchParams, useNavigation } from 'expo-router';
import { useLayoutEffect, useMemo } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { analysisFlowLabel } from '@/ui/analysis/analysisFlowLabels';
import { AnalysisCategoryDonut } from '@/ui/analysis/AnalysisCategoryDonut';
import { AnalysisChartCard } from '@/ui/analysis/AnalysisChartCard';
import { AnalysisHubCategoryList } from '@/ui/analysis/AnalysisHubCategoryList';
import { buildCategoryDonut } from '@/ui/analysis/categoryDonut';
import { AnalysisScopeChrome } from '@/ui/analysis/AnalysisScopeChrome';
import { AnalysisTransactionSheet } from '@/ui/analysis/AnalysisTransactionSheet';
import { analysisScopeFromParams } from '@/ui/analysis/analysisRoutes';
import { analysisScopeChromeFlags } from '@/ui/analysis/analysisReports';
import { useHideArchivedAccountsStackHeader } from '@/ui/analysis/HideArchivedAccountsHeaderButton';
import { useAnalysis } from '@/ui/analysis/useAnalysis';
import { useAnalysisTransactionSheet } from '@/ui/analysis/useAnalysisTransactionSheet';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { Screen } from '@/ui/components/Screen';
import { Subtext } from '@/ui/components/Subtext';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { listRefreshPaint } from '@/ui/presentation/listRefreshPaint';
import { colors, space, textStyles } from '@/ui/theme/tokens';

export default function AnalysisAllCategoriesRoute() {
  const navigation = useNavigation();
  const raw = useLocalSearchParams<Record<string, string | string[]>>();
  const seed = useMemo(() => analysisScopeFromParams(raw), [raw]);

  const analysis = useAnalysis({
    mode: 'overview',
    seed,
  });
  const { state, data } = analysis;
  const period0 = data.window.periods[0];
  const flowLabel = analysisFlowLabel(state.flow);
  const donut = useMemo(
    () => buildCategoryDonut(analysis.hubCategories),
    [analysis.hubCategories],
  );
  const hubSheet = useAnalysisTransactionSheet(analysis);
  useHideArchivedAccountsStackHeader(analysis);

  useLayoutEffect(() => {
    navigation.setOptions({ title: 'All categories' });
  }, [navigation]);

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
            title="Could not load categories"
            body={data.error ?? 'Could not load categories.'}
            onRetry={() => void analysis.reload()}
          />
        </View>
      </Screen>
    );
  }

  return (
    // Stack header owns top inset — same as AnalysisStackScreen reports.
    // Do not include `top` here or the period chrome sits too far down.
    <Screen edges={['left', 'right', 'bottom']}>
      <AnalysisScopeChrome
        analysis={analysis}
        {...analysisScopeChromeFlags('hub')}
      />
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.pad}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>All categories</Text>
        <Subtext style={styles.sub}>
          {flowLabel} · largest → smallest
          {period0 ? ` · ${period0.label}` : ''}
        </Subtext>
        {donut.slices.length > 0 ? (
          <View style={styles.chartCard}>
            <AnalysisChartCard title="Category share">
              <AnalysisCategoryDonut
                slices={donut.slices}
                totalMinor={donut.totalMinor}
                currencySymbol={data.currencySymbol}
                amountDisplayFormat={data.amountDisplayFormat}
                onSlicePress={(slice) => {
                  if (slice.category) hubSheet.openCategory(slice.category);
                }}
              />
            </AnalysisChartCard>
          </View>
        ) : null}
        <AnalysisHubCategoryList
          categories={analysis.hubCategories}
          limit={null}
          flow={state.flow}
          currencySymbol={data.currencySymbol}
          amountDisplayFormat={data.amountDisplayFormat}
          emptyText={`No ${flowLabel} categories in this period. Change the period or account, or add transactions.`}
          onCategoryPress={hubSheet.openCategory}
          onSubcategoryPress={hubSheet.openSubcategory}
          dotColorByCategoryId={donut.colorByCategoryId}
        />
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

const styles = StyleSheet.create({
  flex: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  pad: {
    paddingHorizontal: space[0],
    paddingTop: space[8],
    paddingBottom: space[32],
  },
  title: {
    ...textStyles.titleAboveSubtext,
    marginBottom: space[2],
  },
  sub: { marginBottom: space[10] },
  chartCard: { marginBottom: space[10] },
});
