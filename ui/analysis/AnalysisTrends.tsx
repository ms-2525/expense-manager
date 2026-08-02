import { StyleSheet, Text, View } from 'react-native';
import { GradientSurface } from '@/ui/components/GradientSurface';
import { MoneyText } from '@/ui/components/MoneyText';
import { Subtext } from '@/ui/components/Subtext';
import { useAnalysis } from './useAnalysis';
import { colors, fonts, fontSize, radii, space, textStyles } from '@/ui/theme/tokens';

type Props = {
  trendSeries: ReturnType<typeof useAnalysis>['trendSeries'];
  data: ReturnType<typeof useAnalysis>['data'];
};

export function AnalysisTrends({ trendSeries, data }: Props) {
  const cs = data.currencySymbol;
  const af = data.amountDisplayFormat as any;
  const max = Math.max(
    ...trendSeries.flatMap((s) => [s.incomeMinor, s.expenseMinor, s.transferMinor]),
    1,
  );

  return (
    <View style={styles.container}>
      <Subtext>Always shows Income, Expense, and Transfer across the last 4 periods. Transfer is ₹0 when All accounts is selected.</Subtext>
      {trendSeries.map((point, i) => (
        <GradientSurface key={i} variant="custom" borderRadius={radii.sm} style={styles.barCard}>
          <Text style={styles.barTitle}>{point.label}</Text>
          <Subtext>{data.window.periods[i].range}</Subtext>
          <View style={styles.barRows}>
            <View style={styles.barRow}>
              <Text style={styles.barName}>Income</Text>
              <View style={styles.barTrack}>
                <View style={[styles.barFill, styles.barIncome, { width: `${(point.incomeMinor / max) * 100}%` as any }]} />
              </View>
              <MoneyText minor={point.incomeMinor} currencySymbol={cs} amountDisplayFormat={af} size="md" numberOfLines={1} style={styles.barAmt} />
            </View>
            <View style={styles.barRow}>
              <Text style={styles.barName}>Expense</Text>
              <View style={styles.barTrack}>
                <View style={[styles.barFill, styles.barExpense, { width: `${(point.expenseMinor / max) * 100}%` as any }]} />
              </View>
              <MoneyText minor={point.expenseMinor} currencySymbol={cs} amountDisplayFormat={af} size="md" numberOfLines={1} style={styles.barAmt} />
            </View>
            <View style={styles.barRow}>
              <Text style={styles.barName}>Transfer</Text>
              <View style={styles.barTrack}>
                <View style={[styles.barFill, styles.barTransfer, { width: `${(point.transferMinor / max) * 100}%` as any }]} />
              </View>
              <MoneyText minor={point.transferMinor} currencySymbol={cs} amountDisplayFormat={af} size="md" numberOfLines={1} style={styles.barAmt} />
            </View>
          </View>
        </GradientSurface>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: space[12], paddingTop: space[4], gap: space[8] },
  barCard: { padding: space[12], gap: space[6] },
  barTitle: { ...textStyles.titleAboveSubtext },
  barRows: { gap: space[6], marginTop: space[2] },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: space[8] },
  barName: { fontFamily: fonts.semibold, fontSize: fontSize.sm, color: colors.textMuted, width: 64 },
  barTrack: { flex: 1, height: 12, backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 999, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 999 },
  barIncome: { backgroundColor: colors.moneyPositive },
  barExpense: { backgroundColor: colors.moneyNegative },
  barTransfer: { backgroundColor: '#7eb6ff' },
  barAmt: { width: 72, textAlign: 'right' },
});
