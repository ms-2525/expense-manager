/**
 * Exp / Inv / Inc / Xfer / NET with counts — month list, month cards, Home widget.
 * Day headers use inline density → Net only.
 * `stack` = one card, label/amount lines (month hub: Exp · Inv · Inc · Trf · Net).
 * `homeWidget` = Home swipe page 2 (2×2 colored wells, signed amounts).
 */

import { StyleSheet, Text, View } from 'react-native';

import {
  formatMoneyMinor,
  formatSignedMoneyMinor,
  type AmountDisplayFormat,
  type LedgerPeriodTotals,
} from '@/domain/money';
import {
  moneyColor,
  moneyColorRoleForMinor,
  moneyColorRoleForSigned,
} from '@/ui/presentation';
import { colors, fonts, fontSize, moneyFlow, radii, space } from '@/ui/theme/tokens';

type Density = 'default' | 'compact' | 'inline' | 'typeCounts' | 'stack' | 'homeWidget';

type PeriodFlowBucket = 'expense' | 'investment' | 'income' | 'transfer';

type PeriodFlowGridCell = {
  key: string;
  label: string;
  labelColor: string;
  bucket: PeriodFlowBucket;
  minor: (totals: LedgerPeriodTotals) => number;
  count: (totals: LedgerPeriodTotals) => number;
};

const PERIOD_FLOW_GRID_CELLS: PeriodFlowGridCell[] = [
  {
    key: 'exp',
    label: 'Exp',
    labelColor: moneyFlow.expense.solid,
    bucket: 'expense',
    minor: (t) => t.expenseMinor,
    count: (t) => t.expenseCount,
  },
  {
    key: 'inv',
    label: 'Inv',
    labelColor: colors.accentOrange,
    bucket: 'investment',
    minor: (t) => t.investmentMinor,
    count: (t) => t.investmentCount,
  },
  {
    key: 'inc',
    label: 'Inc',
    labelColor: moneyFlow.income.solid,
    bucket: 'income',
    minor: (t) => t.incomeMinor,
    count: (t) => t.incomeCount,
  },
  {
    key: 'xfer',
    label: 'Xfer',
    labelColor: moneyFlow.transfer.solid,
    bucket: 'transfer',
    minor: (t) => t.transferMinor,
    count: (t) => t.transferCount,
  },
];

function periodFlowBoxStyle(bucket: PeriodFlowBucket) {
  switch (bucket) {
    case 'expense':
      return styles.boxExpense;
    case 'investment':
      return styles.boxInvestment;
    case 'income':
      return styles.boxIncome;
    case 'transfer':
      return styles.boxTransfer;
  }
}

type LedgerPeriodTotalsRowProps = {
  totals: LedgerPeriodTotals;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  density?: Density;
};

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

/** Home widget: signed amounts; investment amount uses orange (not polarity red). */
function formatHomeWidgetCell(
  minor: number,
  count: number,
  bucket: PeriodFlowBucket,
  currencySymbol: string,
  amountDisplayFormat: AmountDisplayFormat,
): { text: string; color: string } {
  if (bucket === 'investment') {
    const formatted = formatMoneyMinor(
      minor,
      currencySymbol,
      amountDisplayFormat,
    );
    return {
      text: `${formatted.text} (${count})`,
      color: colors.accentOrange,
    };
  }
  const formatted = formatSignedMoneyMinor(
    minor,
    currencySymbol,
    amountDisplayFormat,
  );
  return {
    text: `${formatted.text} (${count})`,
    color: moneyColor(moneyColorRoleForSigned(formatted.minor)),
  };
}

/** Day header: Net amount only (next to the date pill), in a polarity pill. */
function InlineTotals({
  totals,
  currencySymbol,
  amountDisplayFormat,
}: Omit<LedgerPeriodTotalsRowProps, 'density'>) {
  const formatted = formatMoneyMinor(
    totals.netMinor,
    currencySymbol,
    amountDisplayFormat,
  );
  const role = moneyColorRoleForMinor(formatted.minor);
  const label = `Net ${formatted.text} (${totals.netCount})`;

  const pillTone =
    role === 'positive'
      ? styles.netPillPositive
      : role === 'negative'
        ? styles.netPillNegative
        : styles.netPillZero;
  const textTone =
    role === 'positive'
      ? styles.netPillTextPositive
      : role === 'negative'
        ? styles.netPillTextNegative
        : styles.netPillTextZero;

  return (
    <View style={styles.inlineWrap}>
      <View style={[styles.netPill, pillTone]}>
        <Text
          style={[styles.netPillText, textTone]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
        >
          {label}
        </Text>
      </View>
    </View>
  );
}

/**
 * Import preview day header: E / I / T counts + day total (ticket 09).
 * No money amounts — volume scan only.
 */
function TypeCountTotals({ totals }: { totals: LedgerPeriodTotals }) {
  return (
    <View style={styles.typeCountWrap}>
      <Text style={styles.typeCountText} numberOfLines={1}>
        <Text style={styles.typeCountMuted}>E </Text>
        <Text style={styles.typeCountExpense}>{totals.expenseCount}</Text>
        <Text style={styles.typeCountMuted}>  Inv </Text>
        <Text style={styles.typeCountInvestment}>{totals.investmentCount}</Text>
        <Text style={styles.typeCountMuted}>  I </Text>
        <Text style={styles.typeCountIncome}>{totals.incomeCount}</Text>
        <Text style={styles.typeCountMuted}>  T </Text>
        <Text style={styles.typeCountTransfer}>{totals.transferCount}</Text>
        <Text style={styles.typeCountTotal}>  · {totals.netCount}</Text>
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
    ...PERIOD_FLOW_GRID_CELLS.map((cell) => ({
      key: cell.key,
      label: cell.label,
      box: periodFlowBoxStyle(cell.bucket),
      labelColor: cell.labelColor,
      ...formatCell(
        cell.minor(totals),
        cell.count(totals),
        currencySymbol,
        amountDisplayFormat,
      ),
    })),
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

/**
 * Single surface card: Exp / Inv / Inc / Trf / Net as stacked label · amount lines.
 * Used on account-ledger month hub (side-by-side with month + closing bal).
 */
function StackTotals({
  totals,
  currencySymbol,
  amountDisplayFormat,
}: Omit<LedgerPeriodTotalsRowProps, 'density'>) {
  const lines = [
    {
      key: 'exp',
      label: 'Exp',
      labelColor: moneyFlow.expense.solid,
      ...formatCell(
        totals.expenseMinor,
        totals.expenseCount,
        currencySymbol,
        amountDisplayFormat,
      ),
    },
    {
      key: 'inv',
      label: 'Inv',
      labelColor: colors.accentOrange,
      ...formatCell(
        totals.investmentMinor,
        totals.investmentCount,
        currencySymbol,
        amountDisplayFormat,
      ),
    },
    {
      key: 'inc',
      label: 'Inc',
      labelColor: moneyFlow.income.solid,
      ...formatCell(
        totals.incomeMinor,
        totals.incomeCount,
        currencySymbol,
        amountDisplayFormat,
      ),
    },
    {
      key: 'trf',
      label: 'Trf',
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
      label: 'Net',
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
    <View style={styles.stackCard}>
      {lines.map((line, index) => (
        <View
          key={line.key}
          style={[
            styles.stackRow,
            line.key === 'net' && styles.stackRowNet,
            index < lines.length - 1 && styles.stackRowDivider,
          ]}
        >
          <Text
            style={[styles.stackLabel, { color: line.labelColor }]}
            numberOfLines={1}
          >
            {line.label}
          </Text>
          <Text
            style={[styles.stackValue, { color: line.color }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.65}
          >
            {line.text}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** Home swipe widget page 2 — compact 2×2 colored wells (Exp·Inv / Inc·Xfer). */
function HomeWidgetTotals({
  totals,
  currencySymbol,
  amountDisplayFormat,
}: Omit<LedgerPeriodTotalsRowProps, 'density'>) {
  return (
    <View style={styles.homeWidgetCard}>
      {PERIOD_FLOW_GRID_CELLS.map((cell) => {
        const { text, color } = formatHomeWidgetCell(
          cell.minor(totals),
          cell.count(totals),
          cell.bucket,
          currencySymbol,
          amountDisplayFormat,
        );
        return (
          <View
            key={cell.key}
            style={[
              styles.gridCell,
              styles.gridCellCompact,
              styles.homeWidgetCell,
              periodFlowBoxStyle(cell.bucket),
            ]}
          >
            <Text
              style={[styles.gridLabel, { color: cell.labelColor }]}
              numberOfLines={1}
            >
              {cell.label}
            </Text>
            <Text
              style={[styles.gridValue, styles.gridValueCompact, { color }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.55}
            >
              {text}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

export function LedgerPeriodTotalsRow({
  totals,
  currencySymbol,
  amountDisplayFormat,
  density = 'default',
}: LedgerPeriodTotalsRowProps) {
  if (density === 'typeCounts') {
    return <TypeCountTotals totals={totals} />;
  }
  if (density === 'inline') {
    return (
      <InlineTotals
        totals={totals}
        currencySymbol={currencySymbol}
        amountDisplayFormat={amountDisplayFormat}
      />
    );
  }
  if (density === 'stack') {
    return (
      <StackTotals
        totals={totals}
        currencySymbol={currencySymbol}
        amountDisplayFormat={amountDisplayFormat}
      />
    );
  }
  if (density === 'homeWidget') {
    return (
      <HomeWidgetTotals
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
  stackCard: {
    flex: 1,
    minWidth: 0,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    backgroundColor: 'rgba(0, 8, 20, 0.35)',
    overflow: 'hidden',
  },
  stackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[6],
    paddingVertical: space[3],
    paddingHorizontal: space[8],
    minHeight: space[22],
  },
  /** Soft highlight on Net only. */
  stackRowNet: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  stackRowDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.strokeStrong,
  },
  stackLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
    flexShrink: 0,
    width: 32,
  },
  stackValue: {
    flex: 1,
    minWidth: 0,
    fontFamily: fonts.semibold,
    fontSize: fontSize.md,
    textAlign: 'right',
  },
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
  boxInvestment: {
    backgroundColor: colors.accentOrangeSoft,
    borderColor: 'rgba(246, 128, 2, 0.45)',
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
  /** Home summary widget — 2×2 flow grid inside one surface card. */
  homeWidgetCard: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'stretch',
    gap: space[6],
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    paddingVertical: space[8],
    paddingHorizontal: space[8],
    overflow: 'hidden',
  },
  homeWidgetCell: {
    flexGrow: 1,
    flexBasis: '46%',
  },
  /** Sizes to content so the day-header bridge can fill the gap. */
  inlineWrap: {
    flexShrink: 1,
    minWidth: 0,
    maxWidth: '55%',
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  /** Import preview: E/I/T counts pill (ticket 09). */
  typeCountWrap: {
    flexShrink: 0,
    borderRadius: radii.pill,
    paddingHorizontal: space[8],
    paddingVertical: space[4],
    borderWidth: 1,
    borderColor: colors.stroke,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  typeCountText: {
    fontFamily: fonts.bold,
    fontSize: Math.round(fontSize.xs * 0.95),
    fontVariant: ['tabular-nums'],
  },
  typeCountMuted: {
    color: colors.textMuted,
    fontFamily: fonts.semibold,
  },
  typeCountExpense: {
    color: colors.moneyNegative,
    fontFamily: fonts.bold,
  },
  typeCountInvestment: {
    color: colors.accentOrange,
    fontFamily: fonts.bold,
  },
  typeCountIncome: {
    color: colors.moneyPositive,
    fontFamily: fonts.bold,
  },
  typeCountTransfer: {
    color: colors.primaryBright,
    fontFamily: fonts.bold,
  },
  typeCountTotal: {
    color: colors.textSoft,
    fontFamily: fonts.bold,
  },
  /** Match ledger day date pill size (padding + type). */
  netPill: {
    flexShrink: 1,
    maxWidth: '100%',
    borderRadius: radii.pill,
    paddingHorizontal: space[12],
    paddingVertical: space[6],
    borderWidth: 1,
  },
  netPillZero: {
    backgroundColor: colors.surface,
    borderColor: colors.strokeStrong,
  },
  netPillNegative: {
    backgroundColor: moneyFlow.expense.soft,
    borderColor: moneyFlow.expense.border,
  },
  netPillPositive: {
    backgroundColor: moneyFlow.income.soft,
    borderColor: moneyFlow.income.border,
  },
  netPillText: {
    fontFamily: fonts.semibold,
    fontSize: Math.round(fontSize.xs * 1.15) + 2,
    includeFontPadding: false,
  },
  netPillTextZero: {
    color: colors.textSoft,
  },
  netPillTextNegative: {
    color: colors.moneyNegative,
  },
  netPillTextPositive: {
    color: colors.moneyPositive,
  },
});
