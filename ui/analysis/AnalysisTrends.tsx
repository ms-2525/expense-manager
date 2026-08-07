import { Text, View } from 'react-native';

import type { AnalysisWindow, TrendSeriesPoint } from '@/domain/analysis';
import type { AmountDisplayFormat } from '@/domain/money';
import { Subtext } from '@/ui/components/Subtext';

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
      <View>
        <Text style={analysisPanelStyles.sectionTitle}>Trends</Text>
        <Subtext style={analysisPanelStyles.sectionSub}>
          Income, expense, and transfer across the last {window.periodCount}{' '}
          periods. Transfer is ₹0 when All accounts is selected.
        </Subtext>
      </View>
      <AnalysisTrendChart
        trendSeries={trendSeries}
        window={window}
        currencySymbol={currencySymbol}
        amountDisplayFormat={amountDisplayFormat}
      />
    </View>
  );
}
