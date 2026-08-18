import { StyleSheet, Text, View } from 'react-native';

import type { AnalysisWindow, TrendSeriesPoint } from '@/domain/analysis';
import type { AmountDisplayFormat } from '@/domain/money';
import { MoneyText } from '@/ui/components/MoneyText';
import { colors, fonts, fontSize, moneyFlow, space } from '@/ui/theme/tokens';

import { analysisZeroAmountCopy } from './analysisFlowLabels';
import { AnalysisChartCard } from './AnalysisChartCard';

const CHART_H = 128;
const BAR_W = 10;

type Props = {
  trendSeries: TrendSeriesPoint[];
  window: AnalysisWindow;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
};

/**
 * Grouped column chart: Income / Expense / Investment / Transfer per period.
 * Pure View layout (no extra chart dependency).
 */
export function AnalysisTrendChart({
  trendSeries,
  window,
  currencySymbol,
  amountDisplayFormat,
}: Props) {
  const max = Math.max(
    1,
    ...trendSeries.flatMap((s) => [
      Math.abs(s.incomeMinor),
      Math.abs(s.expenseMinor),
      Math.abs(s.investmentMinor),
      Math.abs(s.transferMinor),
    ]),
  );

  return (
    <View style={styles.wrap}>
      <AnalysisChartCard
        title="Cash flow by period"
        subtitle={`Newest to oldest · transfer is ${analysisZeroAmountCopy(currencySymbol)} at All accounts`}
        legend={[
          { label: 'Income', color: moneyFlow.income.solid },
          { label: 'Expense', color: moneyFlow.expense.solid },
          { label: 'Investment', color: colors.accentOrange },
          { label: 'Transfer', color: moneyFlow.transfer.solid },
        ]}
      >
        <View style={styles.chartRow}>
          {trendSeries.map((point, i) => {
            const incomeH = Math.max(
              2,
              (Math.abs(point.incomeMinor) / max) * CHART_H,
            );
            const expenseH = Math.max(
              2,
              (Math.abs(point.expenseMinor) / max) * CHART_H,
            );
            const investmentH = Math.max(
              2,
              (Math.abs(point.investmentMinor) / max) * CHART_H,
            );
            const transferH = Math.max(
              2,
              (Math.abs(point.transferMinor) / max) * CHART_H,
            );
            const period = window.periods[i];
            return (
              <View key={`${point.label}-${i}`} style={styles.group}>
                <View style={styles.bars}>
                  <View
                    style={[
                      styles.bar,
                      {
                        height: incomeH,
                        backgroundColor: moneyFlow.income.solid,
                      },
                    ]}
                  />
                  <View
                    style={[
                      styles.bar,
                      {
                        height: expenseH,
                        backgroundColor: moneyFlow.expense.solid,
                      },
                    ]}
                  />
                  <View
                    style={[
                      styles.bar,
                      {
                        height: investmentH,
                        backgroundColor: colors.accentOrange,
                      },
                    ]}
                  />
                  <View
                    style={[
                      styles.bar,
                      {
                        height: transferH,
                        backgroundColor: moneyFlow.transfer.solid,
                      },
                    ]}
                  />
                </View>
                <Text style={styles.groupLabel} numberOfLines={1}>
                  {point.label}
                </Text>
                <Text style={styles.groupRange} numberOfLines={1}>
                  {period?.range ?? ''}
                </Text>
              </View>
            );
          })}
        </View>
      </AnalysisChartCard>

      {/* Exact totals under the chart — compact k/L/Cr stays on bars only. */}
      <AnalysisChartCard title="Period totals" subtitle="Same window as the chart">
        <View style={styles.totalsGrid}>
          {trendSeries.map((point, i) => (
            <View key={`tot-${i}`} style={styles.totalCol}>
              <Text style={styles.totalLabel}>{point.label}</Text>
              <MoneyText
                minor={point.incomeMinor}
                currencySymbol={currencySymbol}
                amountDisplayFormat={amountDisplayFormat}
                size="md"
                numberOfLines={1}
                style={styles.totalAmt}
              />
              <MoneyText
                minor={point.expenseMinor}
                currencySymbol={currencySymbol}
                amountDisplayFormat={amountDisplayFormat}
                size="md"
                numberOfLines={1}
                style={styles.totalAmt}
              />
              <MoneyText
                minor={point.investmentMinor}
                currencySymbol={currencySymbol}
                amountDisplayFormat={amountDisplayFormat}
                size="md"
                numberOfLines={1}
                style={[styles.totalAmt, { color: colors.accentOrange }]}
              />
              <MoneyText
                minor={point.transferMinor}
                currencySymbol={currencySymbol}
                amountDisplayFormat={amountDisplayFormat}
                size="md"
                numberOfLines={1}
                style={[styles.totalAmt, { color: moneyFlow.transfer.solid }]}
              />
            </View>
          ))}
        </View>
      </AnalysisChartCard>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space[10] },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: CHART_H + 36,
    paddingTop: space[4],
  },
  group: {
    flex: 1,
    alignItems: 'center',
    gap: space[4],
  },
  bars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: CHART_H,
    gap: 3,
  },
  bar: {
    width: BAR_W,
    borderRadius: 3,
    minHeight: 2,
  },
  groupLabel: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  groupRange: {
    fontFamily: fonts.regular,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    textAlign: 'center',
  },
  totalsGrid: {
    flexDirection: 'row',
    gap: space[8],
  },
  totalCol: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  totalLabel: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    marginBottom: 2,
  },
  totalAmt: {
    fontSize: fontSize.sm,
  },
});
