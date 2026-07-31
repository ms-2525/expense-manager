/**
 * Exp / Inc / Xfer / NET with counts — month list, month header, day headers.
 * Grid = 4 equal columns (no wrap). Inline = one dense line for day chrome.
 */

import { StyleSheet, Text, View } from 'react-native';

import {
  formatMoneyMinor,
  type AmountDisplayFormat,
  type LedgerPeriodTotals,
  type MoneyColorRole,
} from '@/domain/money';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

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
    color: moneyColor(formatted.colorRole),
  };
}

/** Single dense line: E · I · X · N (for day headers next to the date pill). */
function InlineTotals({
  totals,
  currencySymbol,
  amountDisplayFormat,
}: Omit<LedgerPeriodTotalsRowProps, 'density'>) {
  const parts: { key: string; label: string; text: string; color: string }[] = [
    {
      key: 'e',
      label: 'E',
      ...formatCell(
        totals.expenseMinor,
        totals.expenseCount,
        currencySymbol,
        amountDisplayFormat,
      ),
    },
    {
      key: 'i',
      label: 'I',
      ...formatCell(
        totals.incomeMinor,
        totals.incomeCount,
        currencySymbol,
        amountDisplayFormat,
      ),
    },
    {
      key: 'x',
      label: 'X',
      ...formatCell(
        totals.transferMinor,
        totals.transferCount,
        currencySymbol,
        amountDisplayFormat,
      ),
    },
    {
      key: 'n',
      label: 'N',
      ...formatCell(
        totals.netMinor,
        totals.netCount,
        currencySymbol,
        amountDisplayFormat,
      ),
    },
  ];

  return (
    <View style={styles.inlineWrap}>
      <Text
        style={styles.inlineRoot}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.6}
      >
        {parts.map((p, i) => (
          <Text key={p.key}>
            {i > 0 ? <Text style={styles.inlineSep}> · </Text> : null}
            <Text style={styles.inlineLabel}>{p.label} </Text>
            <Text style={{ color: p.color, fontFamily: fonts.semibold }}>
              {p.text}
            </Text>
          </Text>
        ))}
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
        <View key={c.key} style={styles.gridCell}>
          <Text
            style={[styles.gridLabel, compact && styles.gridLabelCompact]}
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
    alignItems: 'flex-start',
    gap: space[4],
  },
  gridCell: {
    flex: 1,
    minWidth: 0,
  },
  gridLabel: {
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
    marginBottom: 1,
  },
  gridLabelCompact: {
    fontSize: fontSize.xs,
  },
  gridValue: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
  },
  gridValueCompact: {
    fontSize: fontSize['2xs'],
  },
  inlineWrap: {
    flex: 1,
    minWidth: 0,
  },
  inlineRoot: {
    fontSize: fontSize['2xs'],
    fontFamily: fonts.medium,
    color: colors.textSoft,
    textAlign: 'right',
  },
  inlineLabel: {
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
  inlineSep: {
    color: colors.textMuted,
    fontFamily: fonts.regular,
  },
});
