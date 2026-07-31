/**
 * Exp / Inc / Xfer / NET with counts — month list & month cards (boxed grid).
 * Day headers use inline density → Net only.
 */

import { StyleSheet, Text, View } from 'react-native';

import {
  formatMoneyMinor,
  type AmountDisplayFormat,
  type LedgerPeriodTotals,
} from '@/domain/money';
import { moneyColorRoleForMinor, type MoneyColorRole } from '@/ui/presentation';
import { colors, fonts, fontSize, moneyFlow, radii, space } from '@/ui/theme/tokens';

type Density = 'default' | 'compact' | 'inline';

type LedgerPeriodTotalsRowProps = {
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

function formatCell(
  minor: number,
  count: number,
  currencySymbol: string,
  amountDisplayFormat: AmountDisplayFormat,
): { text: string; color: string } {
  const formatted = formatMoneyMinor(minor, currencySymbol, amountDisplayFormat);
  return {
    text: `${formatted.text} (${count})`,
    color: moneyColor(moneyColorRoleForMinor(formatted.minor)),
  };
}

/** Day header: Net amount only (next to the date pill). */
function InlineTotals({
  totals,
  currencySymbol,
  amountDisplayFormat,
}: Omit<LedgerPeriodTotalsRowProps, 'density'>) {
  const net = formatCell(
    totals.netMinor,
    totals.netCount,
    currencySymbol,
    amountDisplayFormat,
  );

  return (
    <View style={styles.inlineWrap}>
      <Text
        style={styles.inlineRoot}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
      >
        <Text style={styles.inlineLabel}>Net </Text>
        <Text style={{ color: net.color, fontFamily: fonts.semibold }}>
          {net.text}
        </Text>
      </Text>
    </View>
  );
}

function GridTotals({
  totals,
  currencySymbol,
  amountDisplayFormat,
  compact,
}: Omit<LedgerPeriodTotalsRowProps, 'density'> & { compact: boolean }) {
  const cells = [
    {
      key: 'exp',
      label: 'Exp',
      box: styles.boxExpense,
      labelColor: moneyFlow.expense.solid,
      ...formatCell(
        totals.expenseMinor,
        totals.expenseCount,
        currencySymbol,
        amountDisplayFormat,
      ),
    },
    {
      key: 'inc',
      label: 'Inc',
      box: styles.boxIncome,
      labelColor: moneyFlow.income.solid,
      ...formatCell(
        totals.incomeMinor,
        totals.incomeCount,
        currencySymbol,
        amountDisplayFormat,
      ),
    },
    {
      key: 'xfer',
      label: 'Xfer',
      box: styles.boxTransfer,
      labelColor: moneyFlow.transfer.solid,
      ...formatCell(
        totals.transferMinor,
        totals.transferCount,
        currencySymbol,
        amountDisplayFormat,
      ),
    },
    {
      key: 'net',
      label: 'NET',
      box: styles.boxNet,
      labelColor: colors.textSoft,
      ...formatCell(
        totals.netMinor,
        totals.netCount,
        currencySymbol,
        amountDisplayFormat,
      ),
    },
  ];

  return (
    <View style={styles.grid}>
      {cells.map((c) => (
        <View
          key={c.key}
          style={[styles.gridCell, c.box, compact && styles.gridCellCompact]}
        >
          <Text
            style={[
              styles.gridLabel,
              compact && styles.gridLabelCompact,
              { color: c.labelColor },
            ]}
            numberOfLines={1}
          >
            {c.label}
          </Text>
          <Text
            style={[
              styles.gridValue,
              compact && styles.gridValueCompact,
              { color: c.color },
            ]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.65}
          >
            {c.text}
          </Text>
        </View>
      ))}
    </View>
  );
}

export function LedgerPeriodTotalsRow({
  totals,
  currencySymbol,
  amountDisplayFormat,
  density = 'default',
}: LedgerPeriodTotalsRowProps) {
  if (density === 'inline') {
    return (
      <InlineTotals
        totals={totals}
        currencySymbol={currencySymbol}
        amountDisplayFormat={amountDisplayFormat}
      />
    );
  }
  return (
    <GridTotals
      totals={totals}
      currencySymbol={currencySymbol}
      amountDisplayFormat={amountDisplayFormat}
      compact={density === 'compact'}
    />
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: space[6],
  },
  gridCell: {
    flex: 1,
    minWidth: 0,
    borderRadius: radii.sm,
    borderWidth: 1.5,
    paddingVertical: space[8],
    paddingHorizontal: space[6],
    alignItems: 'center',
    gap: space[2],
  },
  gridCellCompact: {
    paddingVertical: space[6],
    paddingHorizontal: space[4],
  },
  boxExpense: {
    backgroundColor: moneyFlow.expense.soft,
    borderColor: moneyFlow.expense.border,
  },
  boxIncome: {
    backgroundColor: moneyFlow.income.soft,
    borderColor: moneyFlow.income.border,
  },
  boxTransfer: {
    backgroundColor: moneyFlow.transfer.soft,
    borderColor: moneyFlow.transfer.border,
  },
  boxNet: {
    backgroundColor: colors.primarySoft,
    borderColor: 'rgba(61, 130, 255, 0.40)',
  },
  gridLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  gridLabelCompact: {
    fontSize: fontSize.xs,
  },
  gridValue: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    textAlign: 'center',
    width: '100%',
  },
  gridValueCompact: {
    fontSize: fontSize['2xs'],
  },
  inlineWrap: {
    flex: 1,
    minWidth: 0,
  },
  inlineRoot: {
    fontSize: Math.round(fontSize['2xs'] * 1.15),
    fontFamily: fonts.medium,
    color: colors.textSoft,
    textAlign: 'right',
  },
  inlineLabel: {
    fontFamily: fonts.medium,
    fontSize: Math.round(fontSize.xs * 1.15),
    color: colors.textMuted,
  },
});
