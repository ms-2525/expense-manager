/**
 * Investments report — KPI strip + view pills + category matrix (investment-only).
 *
 * Outflows / Inflows / Net is a 3-up equal-width matrix view switch, not a
 * FilterChipStrip (wrapping chips would break the thirds). Do not “fix” this
 * into FilterChipStrip. Calendar Type/Cash-flow pills are a different family.
 */

import { StyleSheet, Text, View } from 'react-native';

import type { AnalysisFlow, InvestmentMatrixView } from '@/domain/analysis';
import type { AmountDisplayFormat } from '@/domain/money';
import { AppPressable } from '@/ui/components/AppPressable';
import { MoneyText } from '@/ui/components/MoneyText';
import {
  colors,
  fonts,
  fontSize,
  moneyFlow,
  radii,
  space,
} from '@/ui/theme/tokens';

import type { AnalysisMatrixCellPress } from './analysisMatrixCell';
import { AnalysisMatrix } from './AnalysisMatrix';
import type { useAnalysis } from './useAnalysis';

type AnalysisApi = ReturnType<typeof useAnalysis>;

type Props = {
  analysis: AnalysisApi;
  onCellPress: (cell: AnalysisMatrixCellPress) => void;
};

const VIEW_OPTIONS: ReadonlyArray<{
  id: InvestmentMatrixView;
  label: string;
}> = [
  { id: 'outflows', label: 'Outflows only' },
  { id: 'inflows', label: 'Inflows only' },
  { id: 'net', label: 'Net' },
];

function matrixDisplayFlow(view: InvestmentMatrixView): AnalysisFlow {
  if (view === 'inflows') return 'income';
  return 'investment';
}

export function AnalysisInvestmentsReport({ analysis, onCellPress }: Props) {
  const { state, data, investmentMatrix, investmentInflowOutflowTotals } =
    analysis;
  const { inflowMinor, outflowMinor } = investmentInflowOutflowTotals;

  return (
    <View style={styles.root}>
      <View style={styles.kpiRow}>
        <View
          style={[
            styles.kpiChip,
            { backgroundColor: moneyFlow.income.soft },
          ]}
        >
          <View
            style={[styles.kpiDot, { backgroundColor: moneyFlow.income.solid }]}
          />
          <View style={styles.kpiTextCol}>
            <Text style={styles.kpiLabel}>Inflow</Text>
            <MoneyText
              minor={inflowMinor}
              currencySymbol={data.currencySymbol}
              amountDisplayFormat={data.amountDisplayFormat}
              size="md"
              numberOfLines={1}
              style={[styles.kpiAmount, { color: moneyFlow.income.solid }]}
            />
          </View>
        </View>
        <View
          style={[
            styles.kpiChip,
            { backgroundColor: colors.accentOrangeSoft },
          ]}
        >
          <View
            style={[styles.kpiDot, { backgroundColor: colors.accentOrange }]}
          />
          <View style={styles.kpiTextCol}>
            <Text style={styles.kpiLabel}>Outflow</Text>
            <MoneyText
              minor={outflowMinor}
              currencySymbol={data.currencySymbol}
              amountDisplayFormat={data.amountDisplayFormat}
              size="md"
              numberOfLines={1}
              style={[styles.kpiAmount, { color: colors.accentOrange }]}
            />
          </View>
        </View>
      </View>

      <View style={styles.pillRow}>
        {VIEW_OPTIONS.map((opt) => {
          const on = state.investmentMatrixView === opt.id;
          return (
            <AppPressable
              key={opt.id}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              style={({ pressed }) => [
                styles.pill,
                on && styles.pillOn,
                pressed && styles.pressed,
              ]}
              onPress={() => analysis.setInvestmentMatrixView(opt.id)}
            >
              <Text style={[styles.pillText, on && styles.pillTextOn]}>
                {opt.label}
              </Text>
            </AppPressable>
          );
        })}
      </View>

      <AnalysisMatrix
        matrix={investmentMatrix}
        window={data.window}
        currencySymbol={data.currencySymbol}
        amountDisplayFormat={data.amountDisplayFormat}
        flow="investment"
        displayFlow={matrixDisplayFlow(state.investmentMatrixView)}
        periodCount={state.periodCount}
        categoryOptions={analysis.categoryFilterOptions}
        matrixCategoryId={state.matrixCategoryId}
        onCellPress={onCellPress}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: space[8],
  },
  kpiRow: {
    flexDirection: 'row',
    gap: space[4],
  },
  kpiChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[6],
    paddingVertical: space[8],
    paddingHorizontal: space[8],
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.stroke,
  },
  kpiDot: {
    width: 8,
    height: 8,
    borderRadius: 2,
  },
  kpiTextCol: {
    flex: 1,
    minWidth: 0,
  },
  kpiLabel: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  kpiAmount: {
    fontFamily: fonts.bold,
    marginTop: 2,
  },
  pillRow: {
    flexDirection: 'row',
    gap: space[4],
  },
  pill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: space[6],
    paddingHorizontal: space[4],
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    backgroundColor: 'transparent',
  },
  pillOn: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.btnPrimaryBorder,
  },
  pillText: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    textAlign: 'center',
  },
  pillTextOn: {
    color: colors.primaryInk,
  },
  pressed: {
    opacity: 0.85,
  },
});
