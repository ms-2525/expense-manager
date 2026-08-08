import { StyleSheet, Text, View } from 'react-native';

import type { AnalysisWindow, CompareRow } from '@/domain/analysis';
import { formatMoneyMinor, type AmountDisplayFormat } from '@/domain/money';
import { AppPressable } from '@/ui/components/AppPressable';
import { EmptyState } from '@/ui/components/EmptyState';
import { MoneyText } from '@/ui/components/MoneyText';
import { Subtext } from '@/ui/components/Subtext';
import {
  colors,
  fonts,
  fontSize,
  moneyFlow,
  radii,
  space,
} from '@/ui/theme/tokens';

import { AnalysisChartCard } from './AnalysisChartCard';
import { AnalysisReportHeader } from './AnalysisReportHeader';
import { analysisPanelStyles } from './analysisPanelStyles';

type Props = {
  compareRows: CompareRow[];
  window: AnalysisWindow;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  compareA: number;
  compareB: number;
  setCompare: (a: number, b: number) => void;
  /** Custom range is a single period — side-by-side compare is unavailable. */
  isCustomPeriod?: boolean;
};

export function AnalysisCompare({
  compareRows,
  window,
  currencySymbol,
  amountDisplayFormat,
  compareA,
  compareB,
  setCompare,
  isCustomPeriod = false,
}: Props) {
  const periods = window.periods;
  if (isCustomPeriod || periods.length < 2) {
    return (
      <View style={analysisPanelStyles.reportBody}>
        <AnalysisReportHeader
          title="Compare periods"
          subtitle="Side-by-side totals need at least two grain periods"
        />
        <EmptyState
          icon="git-compare-outline"
          title="Need two periods"
          body={
            isCustomPeriod
              ? 'Custom range is a single window. Switch to a grain (month, week…) with 2+ periods to compare.'
              : 'Increase the period count or step to a grain window with at least two columns.'
          }
        />
      </View>
    );
  }

  const summaryRows = compareRows.filter((r) =>
    ['income', 'expense', 'investment', 'transfer', 'net'].includes(r.kind),
  );
  const catRows = compareRows.filter((r) => r.kind === 'category');
  const maxCat = Math.max(
    1,
    ...catRows.map((r) => Math.max(Math.abs(r.p1Minor), Math.abs(r.p2Minor))),
  );

  /**
   * Δ coloring in cash-flow space (Global polarity):
   * - Income / net / transfer: + = better (green)
   * - Expense / investment / category: Δ > 0 means less outflow (better green);
   *   Δ < 0 means more outflow (worse red)
   */
  const netLabel = (netMinor: number, _kind: CompareRow['kind']) => {
    const abs = formatMoneyMinor(Math.abs(netMinor), currencySymbol, amountDisplayFormat).text;
    const prefix = netMinor > 0 ? '+' : netMinor < 0 ? '−' : '';
    // Cash-flow: positive delta is always “more money / less net outflow” → green
    const color =
      netMinor > 0
        ? colors.moneyPositive
        : netMinor < 0
          ? colors.moneyNegative
          : colors.textPrimary;
    return { text: `${prefix}${abs}`, color };
  };

  const p1 = periods[compareA];
  const p2 = periods[compareB];

  return (
    <View style={analysisPanelStyles.reportBody}>
      <AnalysisReportHeader
        title="Compare periods"
        subtitle={`Pick two periods from the last ${window.periodCount}. Side-by-side amounts, then the difference (P1 − P2).`}
      />

      {/* Period pickers — same panel chrome as other reports */}
      <AnalysisChartCard title="Periods" subtitle="Choose Period 1 and Period 2">
        <View style={styles.pickerRow}>
          <View style={styles.pickerCol}>
            <Text style={styles.pickerLabel}>Period 1</Text>
            <View style={styles.pickerOptions}>
              {periods.map((p, i) => (
                <AppPressable
                  key={`a-${i}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: compareA === i }}
                  style={[styles.pickerChip, compareA === i && styles.pickerChipOn]}
                  onPress={() => setCompare(i, compareB)}
                >
                  <Text
                    style={[
                      styles.pickerChipLabel,
                      compareA === i && styles.pickerChipLabelOn,
                    ]}
                  >
                    {p.label}
                  </Text>
                </AppPressable>
              ))}
            </View>
            {p1 ? <Text style={styles.rangeHint}>{p1.range}</Text> : null}
          </View>
          <View style={styles.pickerCol}>
            <Text style={styles.pickerLabel}>Period 2</Text>
            <View style={styles.pickerOptions}>
              {periods.map((p, i) => (
                <AppPressable
                  key={`b-${i}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: compareB === i }}
                  style={[styles.pickerChip, compareB === i && styles.pickerChipOn]}
                  onPress={() => setCompare(compareA, i)}
                >
                  <Text
                    style={[
                      styles.pickerChipLabel,
                      compareB === i && styles.pickerChipLabelOn,
                    ]}
                  >
                    {p.label}
                  </Text>
                </AppPressable>
              ))}
            </View>
            {p2 ? <Text style={styles.rangeHint}>{p2.range}</Text> : null}
          </View>
        </View>
      </AnalysisChartCard>

      {/* Summary metrics */}
      <AnalysisChartCard
        title="Summary"
        subtitle={`${p1?.label ?? 'P1'} vs ${p2?.label ?? 'P2'}`}
        legend={[
          { label: 'Income', color: moneyFlow.income.solid },
          { label: 'Expense', color: moneyFlow.expense.solid },
          { label: 'Investment', color: colors.accentOrange },
          { label: 'Transfer', color: moneyFlow.transfer.solid },
        ]}
      >
        <View style={styles.tableHeader}>
          <View style={styles.tableNameCol}>
            <Text style={styles.tableTh}>Metric</Text>
          </View>
          <View style={styles.tableValCol}>
            <Text style={styles.tableTh}>P1</Text>
          </View>
          <View style={styles.tableValCol}>
            <Text style={styles.tableTh}>P2</Text>
          </View>
          <View style={styles.tableValCol}>
            <Text style={styles.tableTh}>Δ</Text>
          </View>
        </View>
        {summaryRows.map((row) => {
          const net = netLabel(row.netMinor, row.kind);
          const valStyle =
            row.kind === 'transfer'
              ? { color: moneyFlow.transfer.solid }
              : row.kind === 'investment'
                ? { color: colors.accentOrange }
                : undefined;
          return (
            <View key={`sum-${row.kind}`} style={styles.tableRow}>
              <View style={styles.tableNameCol}>
                <Text style={[styles.tableName, styles.tableNameBold]}>{row.name}</Text>
              </View>
              <MoneyText
                minor={row.p1Minor}
                currencySymbol={currencySymbol}
                amountDisplayFormat={amountDisplayFormat}
                size="md"
                numberOfLines={1}
                style={[styles.tableVal, valStyle]}
              />
              <MoneyText
                minor={row.p2Minor}
                currencySymbol={currencySymbol}
                amountDisplayFormat={amountDisplayFormat}
                size="md"
                numberOfLines={1}
                style={[styles.tableVal, valStyle]}
              />
              <Text style={[styles.tableNet, { color: net.color }]} numberOfLines={1}>
                {net.text}
              </Text>
            </View>
          );
        })}
      </AnalysisChartCard>

      {/* Category spend with dual bars */}
      {catRows.length > 0 ? (
        <AnalysisChartCard
          title="Category spend"
          subtitle="Lifestyle expense · cash-flow signed · dual bars for P1 / P2"
          legend={[
            { label: p1?.label ?? 'P1', color: colors.primaryBright },
            { label: p2?.label ?? 'P2', color: colors.textMuted },
          ]}
        >
          {catRows.map((row) => {
            const net = netLabel(row.netMinor, row.kind);
            const p1Pct = Math.min(100, (Math.abs(row.p1Minor) / maxCat) * 100);
            const p2Pct = Math.min(100, (Math.abs(row.p2Minor) / maxCat) * 100);
            return (
              <View key={`cat-${row.name}`} style={styles.catBlock}>
                <View style={styles.catHead}>
                  <Text style={styles.tableName} numberOfLines={1}>
                    {row.categoryIcon ? `${row.categoryIcon}  ` : ''}
                    {row.name}
                  </Text>
                  <Text style={[styles.tableNet, { color: net.color }]} numberOfLines={1}>
                    {net.text}
                  </Text>
                </View>
                <View style={styles.dualBars}>
                  <View style={styles.dualTrack}>
                    <View
                      style={[
                        styles.dualFill,
                        { width: `${p1Pct}%`, backgroundColor: colors.primaryBright },
                      ]}
                    />
                  </View>
                  <View style={styles.dualTrack}>
                    <View
                      style={[
                        styles.dualFill,
                        { width: `${p2Pct}%`, backgroundColor: colors.textMuted },
                      ]}
                    />
                  </View>
                </View>
                <View style={styles.catAmounts}>
                  <MoneyText
                    minor={row.p1Minor}
                    currencySymbol={currencySymbol}
                    amountDisplayFormat={amountDisplayFormat}
                    size="md"
                    numberOfLines={1}
                    style={styles.catAmt}
                  />
                  <MoneyText
                    minor={row.p2Minor}
                    currencySymbol={currencySymbol}
                    amountDisplayFormat={amountDisplayFormat}
                    size="md"
                    numberOfLines={1}
                    style={styles.catAmt}
                  />
                </View>
              </View>
            );
          })}
        </AnalysisChartCard>
      ) : (
        <EmptyState
          icon="git-compare-outline"
          title="No category spend"
          body="No category spend in either period. Pick two periods with expenses, or change the account."
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  pickerRow: { flexDirection: 'row', gap: space[10] },
  pickerCol: { flex: 1, gap: space[4] },
  pickerLabel: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    textTransform: 'uppercase',
  },
  pickerOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: space[4] },
  pickerChip: {
    paddingHorizontal: space[10],
    paddingVertical: space[6],
    borderRadius: radii.sm,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.background,
  },
  pickerChipOn: {
    backgroundColor: colors.primarySoft,
    borderColor: 'rgba(28, 108, 255, 0.45)',
  },
  pickerChipLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  pickerChipLabelOn: { color: colors.primaryBright },
  rangeHint: {
    fontFamily: fonts.regular,
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    marginTop: space[2],
  },

  tableHeader: {
    flexDirection: 'row',
    paddingBottom: space[6],
    borderBottomWidth: 1,
    borderBottomColor: colors.stroke,
    marginBottom: space[2],
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: space[10],
    borderBottomWidth: 1,
    borderBottomColor: colors.stroke,
    alignItems: 'center',
  },
  tableNameCol: { flex: 1, minWidth: 0 },
  tableValCol: { width: 68, alignItems: 'flex-end' },
  tableTh: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    textAlign: 'right',
  },
  tableName: {
    fontFamily: fonts.medium,
    fontSize: fontSize.base,
    color: colors.textPrimary,
  },
  tableNameBold: { fontFamily: fonts.bold },
  tableVal: { width: 68, textAlign: 'right', fontSize: fontSize.sm },
  tableNet: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    width: 68,
    textAlign: 'right',
  },

  catBlock: {
    paddingVertical: space[10],
    borderBottomWidth: 1,
    borderBottomColor: colors.stroke,
    gap: space[4],
  },
  catHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[8],
  },
  dualBars: { gap: 3 },
  dualTrack: {
    height: 4,
    borderRadius: radii.pill,
    backgroundColor: colors.stroke,
    overflow: 'hidden',
  },
  dualFill: { height: '100%', borderRadius: radii.pill, minWidth: 0 },
  catAmounts: { flexDirection: 'row', justifyContent: 'space-between' },
  catAmt: { fontSize: fontSize.sm },

});
