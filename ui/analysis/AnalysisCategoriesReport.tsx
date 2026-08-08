/**
 * Categories matrix wired from useAnalysis — one place for report + account drill.
 */

import type { useAnalysis } from '@/ui/analysis/useAnalysis';

import type { AnalysisMatrixCellPress } from './analysisMatrixCell';
import { AnalysisMatrix } from './AnalysisMatrix';

type AnalysisApi = ReturnType<typeof useAnalysis>;

type Props = {
  analysis: AnalysisApi;
  onCellPress: (cell: AnalysisMatrixCellPress) => void;
};

export function AnalysisCategoriesReport({ analysis, onCellPress }: Props) {
  const { state, data } = analysis;
  return (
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
  );
}
