import { View } from 'react-native';

import type { AnalysisWindow, TrendSeriesPoint } from '@/domain/analysis';
import type { AmountDisplayFormat } from '@/domain/money';

import { AnalysisReportHeader } from './AnalysisReportHeader';
import { analysisZeroAmountCopy } from './analysisFlowLabels';
import { analysisPanelStyles } from './analysisPanelStyles';
import { AnalysisTrendChart } from './AnalysisTrendChart';

type Props = {
  trendSeries: TrendSeriesPoint[];
  window: AnalysisWindow;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
};

export function AnalysisTrends({
  trendSeries,
  window,
  currencySymbol,
  amountDisplayFormat,
}: Props) {
  return (
    <View style={analysisPanelStyles.reportBody}>
      <AnalysisReportHeader
        title="Trends"
        subtitle={`Income, expense, investment, and transfer across the last ${window.periodCount} periods. Transfer is ${analysisZeroAmountCopy(currencySymbol)} when All accounts is selected.`}
      />
      <AnalysisTrendChart
        trendSeries={trendSeries}
        window={window}
        currencySymbol={currencySymbol}
        amountDisplayFormat={amountDisplayFormat}
      />
    </View>
  );
}
