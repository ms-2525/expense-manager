/**
 * Analysis hub “View all categories” — full sorted expandable list for this period.
 * Same data shape as hub top cats; not the multi-period Categories matrix report.
 */

import { useLocalSearchParams, useNavigation } from 'expo-router';
import { useLayoutEffect, useMemo } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { AnalysisChrome } from '@/ui/analysis/AnalysisChrome';
import { AnalysisHubCategoryList } from '@/ui/analysis/AnalysisHubCategoryList';
import { analysisScopeFromParams } from '@/ui/analysis/analysisRoutes';
import { useAnalysis } from '@/ui/analysis/useAnalysis';
import { EmptyState } from '@/ui/components/EmptyState';
import { Screen } from '@/ui/components/Screen';
import { Subtext } from '@/ui/components/Subtext';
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
  const accountNames = ['All accounts', ...data.accounts.map((a) => a.name)];
  const flowLabel = state.flow === 'income' ? 'income' : 'expense';

  useLayoutEffect(() => {
    navigation.setOptions({ title: 'All categories' });
  }, [navigation]);

  if (data.loading) {
    return (
      <Screen edges={['top', 'left', 'right', 'bottom']}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </Screen>
    );
  }

  if (data.error && !data.accounts.length) {
    return (
      <Screen edges={['top', 'left', 'right', 'bottom']}>
        <View style={styles.centered}>
          <EmptyState
            icon="alert-circle-outline"
            title="Could not load categories"
            body={data.error}
            actionLabel="Try again"
            onAction={() => void analysis.reload()}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'left', 'right', 'bottom']}>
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
        style={styles.flex}
        contentContainerStyle={styles.pad}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>All categories</Text>
        <Subtext style={styles.sub}>
          {flowLabel} · largest → smallest
          {period0 ? ` · ${period0.label}` : ''}
        </Subtext>
        <AnalysisHubCategoryList
          categories={analysis.hubCategories}
          limit={null}
          flow={state.flow}
          currencySymbol={data.currencySymbol}
          amountDisplayFormat={data.amountDisplayFormat}
          emptyText={`No ${flowLabel} categories in this period.`}
        />
      </ScrollView>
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
});
