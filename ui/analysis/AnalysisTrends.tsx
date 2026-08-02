import { StyleSheet, Text, View } from 'react-native';
import { useAnalysis } from './useAnalysis';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';
import { formatMoneyMinor } from '@/domain/money';

type Props = {
  data: ReturnType<typeof useAnalysis>['data'];
  trendSeries: ReturnType<typeof useAnalysis>['trendSeries'];
};

function moneyAbs(minor: number, symbol: string): string {
  return formatMoneyMinor(minor, symbol).text;
}

export function AnalysisTrends({ data, trendSeries }: Props) {
  const cs = data.currencySymbol;
  const max = Math.max(
    ...trendSeries.flatMap((s) => [s.incomeMinor, s.expenseMinor, s.transferMinor]),
    1,
  );

  return (
    <View style={styles.container}>
      <Text style={styles.hint}>
        Always shows Income, Expense, and Transfer for the last 4 periods.
        Transfer is ₹0 when All accounts is selected.
      </Text>
      {trendSeries.map((point, i) => (
        <View key={i} style={styles.barGroup}>
          <Text style={styles.barLabel}>{point.label}</Text>
          <Text style={styles.barRange}>{data.window.periods[i].range}</Text>
          <View style={styles.barRow}>
            <Text style={styles.barName}>Income</Text>
            <View style={styles.barTrack}>
              <View style={[styles.barFill, styles.barIncome, { width: `${(point.incomeMinor / max) * 100}%` as any }]} />
            </View>
            <Text style={[styles.barAmt, { color: colors.moneyPositive }]}>
              {moneyAbs(point.incomeMinor, cs)}
            </Text>
          </View>
          <View style={styles.barRow}>
            <Text style={styles.barName}>Expense</Text>
            <View style={styles.barTrack}>
              <View style={[styles.barFill, styles.barExpense, { width: `${(point.expenseMinor / max) * 100}%` as any }]} />
            </View>
            <Text style={[styles.barAmt, { color: colors.moneyNegative }]}>
              {moneyAbs(point.expenseMinor, cs)}
            </Text>
          </View>
          <View style={styles.barRow}>
            <Text style={styles.barName}>Transfer</Text>
            <View style={styles.barTrack}>
              <View style={[styles.barFill, styles.barTransfer, { width: `${(point.transferMinor / max) * 100}%` as any }]} />
            </View>
            <Text style={[styles.barAmt, { color: colors.textMuted }]}>
              {moneyAbs(point.transferMinor, cs)}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: space[12],
    paddingTop: space[4],
    gap: space[10],
  },
  hint: {
    fontFamily: fonts.regular,
    fontSize: fontSize['2xs'],
    color: colors.textMuted,
    lineHeight: 16,
    marginBottom: space[4],
  },
  barGroup: {
    gap: space[4],
    marginBottom: space[6],
  },
  barLabel: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    color: colors.textPrimary,
  },
  barRange: {
    fontFamily: fonts.regular,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    marginBottom: space[4],
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
  },
  barName: {
    fontFamily: fonts.semibold,
    fontSize: fontSize['2xs'],
    color: colors.textMuted,
    width: 56,
  },
  barTrack: {
    flex: 1,
    height: 10,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 999,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 999,
  },
  barIncome: {
    backgroundColor: colors.moneyPositive,
  },
  barExpense: {
    backgroundColor: colors.moneyNegative,
  },
  barTransfer: {
    backgroundColor: '#7eb6ff',
  },
  barAmt: {
    fontFamily: fonts.bold,
    fontSize: fontSize['2xs'],
    width: 64,
    textAlign: 'right',
  },
});
