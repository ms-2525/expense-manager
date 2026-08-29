/**
 * Exp / Inv / Inc / Trf / NET with counts — month list, month cards, Search.
 * Day headers use inline density → signed Net only.
 * `stack` = one card, label/amount lines (month hub: Exp · Inv · Inc · Trf · Net).
 * `scroll` = sideways Search strip (Exp · Inv · Inc · NET · Trf); full Settings amounts.
 */

import { ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  type AmountDisplayFormat,
  type LedgerPeriodTotals,
} from '@/domain/money';
import { horizontalChipNoTruncate } from '@/ui/components/horizontalChipNoTruncate';
import { MoneyPolarityPill } from '@/ui/components/MoneyPolarityPill';
import {
  homePeriodFlowLineDisplay,
  ledgerDayHeaderNetDisplay,
  ledgerDayTypeCountSegments,
  ledgerDayTypeCountSpokenLabel,
  LEDGER_PERIOD_SCROLL_FLOW_KEYS,
  ledgerPeriodFlowLabel,
  ledgerPeriodFlowLineDisplay,
  ledgerPeriodNetFormulaParts,
  periodFlowLabelColor,
  type LedgerDayTypeCountKey,
  type LedgerPeriodScrollFlowKey,
} from '@/ui/presentation';
import { colors, fonts, fontSize, moneyFlow, radii, space } from '@/ui/theme/tokens';

type Density = 'default' | 'compact' | 'inline' | 'typeCounts' | 'stack' | 'scroll';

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
    label: ledgerPeriodFlowLabel('transfer'),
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
  return ledgerPeriodFlowLineDisplay(
    minor,
    count,
    currencySymbol,
    amountDisplayFormat,
  );
}

/** Day header: Net amount only (next to the date pill), in a polarity pill. */
function InlineTotals({
  totals,
  currencySymbol,
  amountDisplayFormat,
}: Omit<LedgerPeriodTotalsRowProps, 'density'>) {
  const formatted = ledgerDayHeaderNetDisplay(
    totals.netMinor,
    totals.netCount,
    currencySymbol,
    amountDisplayFormat,
  );

  return (
    <View style={styles.inlineWrap}>
      <MoneyPolarityPill text={formatted.text} minor={totals.netMinor} />
    </View>
  );
}

/**
 * Import preview + catch-up day header: Exp / Inv / Inc / Trf counts.
 * Zero types omitted. No money amounts — volume scan only.
 */
function TypeCountTotals({ totals }: { totals: LedgerPeriodTotals }) {
  const segments = ledgerDayTypeCountSegments(totals);
  return (
    <View
      style={styles.typeCountWrap}
      accessibilityRole="text"
      accessibilityLabel={ledgerDayTypeCountSpokenLabel(segments)}
    >
      <Text style={styles.typeCountText} numberOfLines={1}>
        {segments.map((segment, index) => (
          <Text key={segment.key}>
            <Text
              style={
                segment.key === 'total'
                  ? styles.typeCountTotal
                  : styles.typeCountMuted
              }
            >
              {typeCountSegmentPrefix(segment.label, segment.key, index)}
            </Text>
            <Text style={typeCountValueStyle(segment.key)}>{segment.count}</Text>
          </Text>
        ))}
      </Text>
    </View>
  );
}

function typeCountSegmentPrefix(
  label: string,
  key: LedgerDayTypeCountKey,
  index: number,
): string {
  const gap = index === 0 ? '' : '  ';
  if (key === 'total') {
    return `${gap}· `;
  }
  return `${gap}${label} `;
}

function typeCountValueStyle(key: LedgerDayTypeCountKey) {
  switch (key) {
    case 'expense':
      return styles.typeCountExpense;
    case 'investment':
      return styles.typeCountInvestment;
    case 'income':
      return styles.typeCountIncome;
    case 'transfer':
      return styles.typeCountTransfer;
    case 'total':
      return styles.typeCountTotal;
  }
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
      label: ledgerPeriodFlowLabel('transfer'),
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

function scrollFlowMinor(
  key: LedgerPeriodScrollFlowKey,
  totals: LedgerPeriodTotals,
): { minor: number; count: number } {
  switch (key) {
    case 'expense':
      return { minor: totals.expenseMinor, count: totals.expenseCount };
    case 'investment':
      return { minor: totals.investmentMinor, count: totals.investmentCount };
    case 'income':
      return { minor: totals.incomeMinor, count: totals.incomeCount };
    case 'net':
      return { minor: totals.netMinor, count: totals.netCount };
    case 'transfer':
      return { minor: totals.transferMinor, count: totals.transferCount };
  }
}

function scrollFlowDisplay(
  key: LedgerPeriodScrollFlowKey,
  totals: LedgerPeriodTotals,
  currencySymbol: string,
  amountDisplayFormat: AmountDisplayFormat,
) {
  const { minor, count } = scrollFlowMinor(key, totals);
  if (key === 'transfer') {
    return homePeriodFlowLineDisplay(
      Math.abs(minor),
      count,
      'transfer',
      currencySymbol,
      amountDisplayFormat,
    );
  }
  return ledgerPeriodFlowLineDisplay(
    minor,
    count,
    currencySymbol,
    amountDisplayFormat,
  );
}

function scrollFlowBox(key: LedgerPeriodScrollFlowKey) {
  switch (key) {
    case 'expense':
      return styles.boxExpense;
    case 'investment':
      return styles.boxInvestment;
    case 'income':
      return styles.boxIncome;
    case 'transfer':
      return styles.boxTransfer;
    case 'net':
      return styles.boxNet;
  }
}

function scrollFlowLabelColor(key: LedgerPeriodScrollFlowKey): string {
  if (key === 'net') return colors.textSoft;
  return periodFlowLabelColor(key);
}

function ScrollFlowLabel({
  flowKey,
  label,
  labelColor,
}: {
  flowKey: LedgerPeriodScrollFlowKey;
  label: string;
  labelColor: string;
}) {
  if (flowKey !== 'net') {
    return (
      <Text
        style={[
          styles.scrollLabel,
          { color: labelColor },
          horizontalChipNoTruncate.label,
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    );
  }
  return (
    <Text
      style={[styles.scrollLabel, horizontalChipNoTruncate.label]}
      numberOfLines={1}
    >
      {ledgerPeriodNetFormulaParts().map((part, index) => (
        <Text key={`${part.text}-${index}`} style={{ color: part.color }}>
          {part.text}
        </Text>
      ))}
    </Text>
  );
}

/**
 * Search: sideways Exp / Inv / Inc / NET (Exp+Inv+Inc) / Trf so Settings amount format
 * is not squeezed. Cells size to the amount; the row scrolls.
 */
function ScrollTotals({
  totals,
  currencySymbol,
  amountDisplayFormat,
}: Omit<LedgerPeriodTotalsRowProps, 'density'>) {
  const cells = LEDGER_PERIOD_SCROLL_FLOW_KEYS.map((key) => {
    const label = ledgerPeriodFlowLabel(key);
    const display = scrollFlowDisplay(
      key,
      totals,
      currencySymbol,
      amountDisplayFormat,
    );
    return {
      key,
      label,
      labelColor: scrollFlowLabelColor(key),
      box: scrollFlowBox(key),
      text: display.text,
      color: display.color,
    };
  });
  const spoken = cells.map((c) => `${c.label} ${c.text}`).join(', ');

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      accessibilityRole="text"
      accessibilityLabel={spoken}
      contentContainerStyle={styles.scrollRow}
      style={styles.scroll}
    >
      {cells.map((c) => (
        <View
          key={c.key}
          style={[styles.scrollCell, c.box, horizontalChipNoTruncate.chip]}
        >
          <ScrollFlowLabel
            flowKey={c.key}
            label={c.label}
            labelColor={c.labelColor}
          />
          <Text
            style={[
              styles.scrollValue,
              { color: c.color },
              horizontalChipNoTruncate.label,
            ]}
            numberOfLines={1}
          >
            {c.text}
          </Text>
        </View>
      ))}
    </ScrollView>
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
  if (density === 'scroll') {
    return (
      <ScrollTotals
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
    backgroundColor: colors.scrimSoft,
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
    backgroundColor: colors.whiteA05,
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
  scroll: {
    flexGrow: 0,
    marginBottom: space[8],
  },
  scrollRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: space[6],
    paddingVertical: space[4],
  },
  scrollCell: {
    flexShrink: 0,
    borderRadius: radii.sm,
    borderWidth: 1.5,
    paddingVertical: space[6],
    paddingHorizontal: space[8],
    alignItems: 'flex-start',
    gap: space[2],
  },
  scrollLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  scrollValue: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    fontVariant: ['tabular-nums'],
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
    borderColor: colors.orangeA45,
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
    borderColor: colors.primaryA40,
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
  /** Sizes to content so the day-header bridge can fill the gap. */
  inlineWrap: {
    flexShrink: 1,
    minWidth: 0,
    maxWidth: '55%',
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  /** Import preview + catch-up: Exp/Inv/Inc/Trf counts pill. */
  typeCountWrap: {
    flexShrink: 0,
    borderRadius: radii.pill,
    paddingHorizontal: space[8],
    paddingVertical: space[4],
    borderWidth: 1,
    borderColor: colors.stroke,
    backgroundColor: colors.whiteA05,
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
    color: colors.primaryInk,
    fontFamily: fonts.bold,
  },
  typeCountTotal: {
    color: colors.textSoft,
    fontFamily: fonts.bold,
  },
});
