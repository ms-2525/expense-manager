/**
 * Home swipe widget page 2 — period flow (EXP · INV / INC · TRF).
 * Shares the fixed {@link HOME_WIDGET_CARD_HEIGHT} shell with widget 1.
 */

import { StyleSheet, Text, View } from 'react-native';

import type { AmountDisplayFormat, HomePeriodFlowTotals } from '@/domain/money';
import {
  homePeriodFlowLineDisplay,
  periodFlowLabelColor,
  type PeriodFlowBucket,
} from '@/ui/presentation';
import { homeScreenStyles as homeStyles } from '@/ui/screens/homeScreenStyles';
import { colors, moneyFlow } from '@/ui/theme/tokens';

type FlowBucket = PeriodFlowBucket;

const flowWellStyles = StyleSheet.create({
  expense: {
    backgroundColor: moneyFlow.expense.soft,
    borderColor: moneyFlow.expense.border,
  },
  investment: {
    backgroundColor: colors.accentOrangeSoft,
    borderColor: 'rgba(246, 128, 2, 0.45)',
  },
  income: {
    backgroundColor: moneyFlow.income.soft,
    borderColor: moneyFlow.income.border,
  },
  transfer: {
    backgroundColor: moneyFlow.transfer.soft,
    borderColor: moneyFlow.transfer.border,
  },
});

type FlowCell = {
  key: string;
  homeLabel: string;
  bucket: FlowBucket;
  minor: (t: HomePeriodFlowTotals) => number;
  count: (t: HomePeriodFlowTotals) => number;
  wellStyle: (typeof flowWellStyles)[keyof typeof flowWellStyles];
};

const FLOW_ROWS: FlowCell[][] = [
  [
    {
      key: 'exp',
      homeLabel: 'EXP',
      bucket: 'expense',
      minor: (t) => t.expenseMinor,
      count: (t) => t.expenseCount,
      wellStyle: flowWellStyles.expense,
    },
    {
      key: 'inv',
      homeLabel: 'INV',
      bucket: 'investment',
      minor: (t) => t.investmentMinor,
      count: (t) => t.investmentCount,
      wellStyle: flowWellStyles.investment,
    },
  ],
  [
    {
      key: 'inc',
      homeLabel: 'INC',
      bucket: 'income',
      minor: (t) => t.incomeMinor,
      count: (t) => t.incomeCount,
      wellStyle: flowWellStyles.income,
    },
    {
      key: 'xfer',
      homeLabel: 'TRF',
      bucket: 'transfer',
      minor: (t) => t.transferVolumeMinor,
      count: (t) => t.transferCount,
      wellStyle: flowWellStyles.transfer,
    },
  ],
];

type HomePeriodFlowWidgetProps = {
  totals: HomePeriodFlowTotals;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
};

/** Fixed-height 2×2 bordered wells — matches HomeBalancesSummary shell. */
export function HomePeriodFlowWidget({
  totals,
  currencySymbol,
  amountDisplayFormat,
}: HomePeriodFlowWidgetProps) {
  return (
    <View style={homeStyles.widgetCard}>
      <View style={homeStyles.widgetFlowGrid}>
        {FLOW_ROWS.map((row) => (
          <View key={row.map((c) => c.key).join('-')} style={homeStyles.widgetFlowRow}>
            {row.map((cell) => {
              const { text, color } = homePeriodFlowLineDisplay(
                cell.minor(totals),
                cell.count(totals),
                cell.bucket,
                currencySymbol,
                amountDisplayFormat,
              );
              return (
                <View
                  key={cell.key}
                  style={[homeStyles.widgetFlowCell, cell.wellStyle]}
                >
                  <Text
                    style={homeStyles.widgetFlowLine}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.55}
                  >
                    <Text
                      style={[
                        homeStyles.widgetFlowLabel,
                        { color: periodFlowLabelColor(cell.bucket) },
                      ]}
                    >
                      {cell.homeLabel}:{' '}
                    </Text>
                    <Text
                      style={[homeStyles.widgetFlowAmount, { color }]}
                    >
                      {text}
                    </Text>
                  </Text>
                </View>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}
