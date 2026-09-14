/**
 * Categories matrix wired from useAnalysis — one place for report + account drill.
 * The table is followed by the Category trend line for the rows on screen.
 */

import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { matrixColumnTotals } from '@/domain/analysis';
import { analysisFlowSolid } from '@/ui/analysis/analysisFlowColors';
import { analysisFlowLabel } from '@/ui/analysis/analysisFlowLabels';
import type { useAnalysis } from '@/ui/analysis/useAnalysis';
import { space } from '@/ui/theme/tokens';

import { AnalysisCategoryTrend } from './AnalysisCategoryTrend';
import type { AnalysisMatrixCellPress } from './analysisMatrixCell';
import { AnalysisMatrix } from './AnalysisMatrix';
import { categoryTrendPoints } from './categoryTrend';

type AnalysisApi = ReturnType<typeof useAnalysis>;

type Props = {
  analysis: AnalysisApi;
  onCellPress: (cell: AnalysisMatrixCellPress) => void;
};

export function AnalysisCategoriesReport({ analysis, onCellPress }: Props) {
  const { state, data } = analysis;
  const periods = data.window.periods;
  const trendPoints = useMemo(
    () =>
      categoryTrendPoints(
        periods,
        matrixColumnTotals(analysis.matrix, periods.length).periods,
      ),
    [analysis.matrix, periods],
  );
  const selectedName =
    state.matrixCategoryId == null
      ? null
      : (analysis.categoryFilterOptions.find(
          (c) => c.id === state.matrixCategoryId,
        )?.name ?? null);

  return (
    <View style={styles.root}>
      <AnalysisMatrix
        matrix={analysis.matrix}
        window={data.window}
        currencySymbol={data.currencySymbol}
        amountDisplayFormat={data.amountDisplayFormat}
        flow={state.flow}
        periodCount={state.periodCount}
        categoryOptions={analysis.categoryFilterOptions}
        matrixCategoryId={state.matrixCategoryId}
        onCellPress={onCellPress}
      />
      {analysis.matrix.length > 0 && periods.length > 0 ? (
        <AnalysisCategoryTrend
          points={trendPoints}
          subtitle={`${selectedName ?? 'All categories'} · ${analysisFlowLabel(state.flow)} · newest to oldest`}
          color={analysisFlowSolid(state.flow)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: space[10] },
});
