import { StyleSheet, Text, View } from 'react-native';

import type { CategoryRankEntry } from '@/domain/analysis';
import type { AmountDisplayFormat } from '@/domain/money';
import { MoneyText } from '@/ui/components/MoneyText';
import { colors, fonts, fontSize, moneyFlow, space } from '@/ui/theme/tokens';

import { AnalysisChartCard } from './AnalysisChartCard';

type Props = {
  categories: CategoryRankEntry[];
  flow: 'expense' | 'income';
  periodLabel: string;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
};

/**
 * Horizontal bar chart for top categories on Overview — sits in a chart card.
 */
export function AnalysisCategoryChart({
  categories,
  flow,
  periodLabel,
  currencySymbol,
  amountDisplayFormat,
}: Props) {
  if (categories.length === 0) return null;

  const max = Math.max(...categories.map((c) => c.amountMinor), 1);
  const barColor = flow === 'income' ? moneyFlow.income.solid : moneyFlow.expense.solid;
  const sign = flow === 'expense' ? -1 : 1;

  return (
    <AnalysisChartCard
      title={`Top ${flow} mix`}
      subtitle={`${periodLabel} · share of top ${categories.length}`}
      legend={[{ label: flow === 'income' ? 'Income' : 'Expense', color: barColor }]}
    >
      <View style={styles.rows}>
        {categories.map((c) => {
          const pct = Math.min(100, (c.amountMinor / max) * 100);
          return (
            <View key={c.categoryId} style={styles.row}>
              <Text style={styles.name} numberOfLines={1}>
                {c.categoryIcon ? `${c.categoryIcon} ` : ''}
                {c.categoryName}
              </Text>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${pct}%`, backgroundColor: barColor }]} />
              </View>
              <MoneyText
                minor={c.amountMinor * sign}
                currencySymbol={currencySymbol}
                amountDisplayFormat={amountDisplayFormat}
                size="md"
                numberOfLines={1}
                style={styles.amt}
              />
            </View>
          );
        })}
      </View>
    </AnalysisChartCard>
  );
}

const styles = StyleSheet.create({
  rows: { gap: space[8] },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
  },
  name: {
    width: 88,
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textPrimary,
  },
  track: {
    flex: 1,
    height: 10,
    borderRadius: 999,
    backgroundColor: colors.stroke,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 999,
    minWidth: 2,
  },
  amt: {
    width: 72,
    textAlign: 'right',
    fontSize: fontSize.sm,
  },
});
