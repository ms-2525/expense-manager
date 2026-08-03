import { StyleSheet, Text, View } from 'react-native';

import type { AnalysisWindow, TrendSeriesPoint } from '@/domain/analysis';
import type { AmountDisplayFormat } from '@/domain/money';
import { Subtext } from '@/ui/components/Subtext';
import { space, textStyles } from '@/ui/theme/tokens';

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
    <View style={styles.container}>
      <Text style={styles.title}>Trends</Text>
      <Subtext>
        Income, expense, and transfer across the last {window.periodCount} periods. Transfer is ₹0
        when All accounts is selected.
      </Subtext>
      <AnalysisTrendChart
        trendSeries={trendSeries}
        window={window}
        currencySymbol={currencySymbol}
        amountDisplayFormat={amountDisplayFormat}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingTop: space[4], gap: space[8] },
  title: { ...textStyles.titleAboveSubtext },
});
