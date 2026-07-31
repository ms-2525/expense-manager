/**
 * Window summary — Income, Expense, Transfer totals for account ledger chrome.
 */

import { StyleSheet, Text, View } from 'react-native';

import {
  formatMoneyMinor,
  type AmountDisplayFormat,
  type LedgerPeriodTotals,
} from '@/domain/money';
import { moneyColorRoleForMinor, type MoneyColorRole } from '@/ui/presentation';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

type Density = 'default' | 'compact';

type LedgerTypeTotalsRowProps = {
  totals: LedgerPeriodTotals;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  density?: Density;
};

function moneyColor(role: MoneyColorRole): string {
  if (role === 'positive') return colors.moneyPositive;
  if (role === 'negative') return colors.moneyNegative;
  return colors.textPrimary;
}

type CellDef = {
  key: string;
  label: string;
  minor: number;
};

export function LedgerTypeTotalsRow({
  totals,
  currencySymbol,
  amountDisplayFormat,
  density = 'default',
}: LedgerTypeTotalsRowProps) {
  const compact = density === 'compact';

  const cells: CellDef[] = [
    { key: 'income', label: 'INC', minor: totals.incomeMinor },
    { key: 'expense', label: 'EXP', minor: totals.expenseMinor },
    { key: 'transfer', label: 'TRF', minor: totals.transferMinor },
  ];

  return (
    <View style={[styles.row, compact && styles.rowCompact]}>
      {cells.map((cell) => {
        const formatted = formatMoneyMinor(
          cell.minor,
          currencySymbol,
          amountDisplayFormat,
        );
        return (
          <View key={cell.key} style={styles.cell}>
            <Text style={[styles.label, compact && styles.labelCompact]}>
              {cell.label}
            </Text>
            <Text
              style={[
                styles.value,
                compact && styles.valueCompact,
                { color: moneyColor(moneyColorRoleForMinor(formatted.minor)) },
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.6}
            >
              {formatted.text}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: space[12],
    paddingVertical: space[8],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.stroke,
  },
  rowCompact: {
    flex: 1,
    minWidth: 0,
    gap: space[6],
    paddingVertical: 0,
    borderBottomWidth: 0,
  },
  cell: {
    flex: 1,
    minWidth: 0,
    gap: space[2],
  },
  label: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  labelCompact: {
    fontSize: fontSize['2xs'],
    letterSpacing: 0.2,
  },
  value: {
    fontFamily: fonts.bold,
    fontSize: fontSize['2xl'],
  },
  valueCompact: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
  },
});
