import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import type { CalendarDayCell } from '@/domain/analysis';
import {
  formatMinorAmount,
  type AmountDisplayFormat,
} from '@/domain/money';
import { AppPressable } from '@/ui/components/AppPressable';
import {
  colors,
  fonts,
  fontSize,
  moneyFlow,
  radii,
  space,
  textStyles,
} from '@/ui/theme/tokens';

import { AnalysisCategoryFilter } from './AnalysisCategoryFilter';
import type { MatrixCategoryOption } from './useAnalysis';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTH_NAMES = [
  '',
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/** 7 equal columns — hairline grid; full width of Screen content (no nested inset). */
const CELL_W = `${100 / 7}%` as const;

const LEGEND = [
  { label: 'Expense', color: moneyFlow.expense.solid },
  { label: 'Income', color: moneyFlow.income.solid },
  { label: 'Transfer', color: moneyFlow.transfer.solid },
] as const;

type Props = {
  calYear: number;
  calMonth: number;
  calCells: CalendarDayCell[];
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  categoryOptions: MatrixCategoryOption[];
  matrixCategoryId: string | null;
  onMatrixCategoryChange: (categoryId: string | null) => void;
  onPrev: () => void;
  onNext: () => void;
  onDayPress: (day: number) => void;
};

/**
 * Full amount text for a dense day cell — no currency symbol (legend + profile
 * imply money); color alone encodes E / I / T. Shrinks long figures to fit.
 */
function dayAmountText(
  minor: number,
  amountDisplayFormat: AmountDisplayFormat,
): string {
  return formatMinorAmount(Math.abs(minor), amountDisplayFormat);
}

/**
 * Cash-flow calendar — full width of the Screen content band.
 * No chart-card padding: only the global `layout.screenHorizontalPadding` (12)
 * from `Screen` insets the grid.
 */
export function AnalysisCalendar({
  calYear,
  calMonth,
  calCells,
  currencySymbol: _cs,
  amountDisplayFormat,
  categoryOptions,
  matrixCategoryId,
  onMatrixCategoryChange,
  onPrev,
  onNext,
  onDayPress,
}: Props) {
  const activeDays = calCells.filter(
    (c) =>
      !c.isEmpty &&
      (c.expenseMinor > 0 || c.incomeMinor > 0 || c.transferMinor > 0),
  ).length;

  return (
    <View style={styles.container}>
      <AnalysisCategoryFilter
        options={categoryOptions}
        categoryId={matrixCategoryId}
        onChange={onMatrixCategoryChange}
        sheetHint="Show one category on the calendar, or all."
      />

      <View style={styles.nav}>
        <AppPressable
          accessibilityRole="button"
          accessibilityLabel="Previous month"
          style={styles.navBtn}
          onPress={onPrev}
          hitSlop={4}
        >
          <Ionicons name="chevron-back" size={20} color={colors.textPrimary} />
        </AppPressable>
        <View style={styles.navCenter}>
          <Text style={styles.navTitle}>
            {MONTH_NAMES[calMonth]} {calYear}
          </Text>
          <Text style={styles.navSub}>
            {activeDays} day{activeDays !== 1 ? 's' : ''} with activity · tap a day
          </Text>
        </View>
        <AppPressable
          accessibilityRole="button"
          accessibilityLabel="Next month"
          style={styles.navBtn}
          onPress={onNext}
          hitSlop={4}
        >
          <Ionicons name="chevron-forward" size={20} color={colors.textPrimary} />
        </AppPressable>
      </View>

      <View style={styles.legend}>
        {LEGEND.map((item) => (
          <View key={item.label} style={styles.legendItem}>
            <View style={[styles.swatch, { backgroundColor: item.color }]} />
            <Text style={styles.legendLabel}>{item.label}</Text>
          </View>
        ))}
      </View>

      {/* Full-bleed within Screen’s 12px — no second card inset */}
      <View style={styles.gridShell}>
        <View style={styles.weekRow}>
          {WEEKDAYS.map((w) => (
            <Text key={w} style={styles.weekLabel}>
              {w}
            </Text>
          ))}
        </View>

        <View style={styles.grid}>
          {calCells.map((cell, i) => {
            if (cell.isEmpty) {
              return (
                <View
                  key={`e-${i}`}
                  style={[styles.dayCell, styles.dayEmpty]}
                />
              );
            }

            const hasActivity =
              cell.expenseMinor > 0 ||
              cell.incomeMinor > 0 ||
              cell.transferMinor > 0;

            const lines: { text: string; color: string; a11y: string }[] = [];
            if (cell.expenseMinor > 0) {
              const t = dayAmountText(cell.expenseMinor, amountDisplayFormat);
              lines.push({
                text: t,
                color: moneyFlow.expense.solid,
                a11y: `expense ${t}`,
              });
            }
            if (cell.incomeMinor > 0) {
              const t = dayAmountText(cell.incomeMinor, amountDisplayFormat);
              lines.push({
                text: t,
                color: moneyFlow.income.solid,
                a11y: `income ${t}`,
              });
            }
            if (cell.transferMinor > 0) {
              const t = dayAmountText(cell.transferMinor, amountDisplayFormat);
              lines.push({
                text: t,
                color: moneyFlow.transfer.solid,
                a11y: `transfer ${t}`,
              });
            }

            const a11yLabel = hasActivity
              ? `Day ${cell.day}, ${lines.map((l) => l.a11y).join(', ')}`
              : `Day ${cell.day}`;

            return (
              <AppPressable
                key={`d-${cell.day}`}
                accessibilityRole="button"
                accessibilityLabel={a11yLabel}
                style={[
                  styles.dayCell,
                  hasActivity && styles.dayActive,
                  cell.isToday && styles.dayToday,
                ]}
                onPress={() => onDayPress(cell.day)}
              >
                <Text
                  style={[styles.dayNum, cell.isToday && styles.dayNumToday]}
                >
                  {cell.day}
                </Text>
                <View style={styles.amountStack}>
                  {lines.map((ln, li) => (
                    <Text
                      key={li}
                      style={[styles.dayLine, { color: ln.color }]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.55}
                    >
                      {ln.text}
                    </Text>
                  ))}
                </View>
              </AppPressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  /** No horizontal padding — Screen already applies layout.screenHorizontalPadding. */
  container: {
    paddingTop: space[2],
    gap: space[6],
  },
  nav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[8],
  },
  navBtn: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navCenter: { alignItems: 'center', flex: 1 },
  navTitle: { ...textStyles.titleAboveSubtext, fontSize: fontSize.lg },
  navSub: {
    fontFamily: fonts.regular,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    marginTop: 2,
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space[10],
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
  },
  swatch: {
    width: 8,
    height: 8,
    borderRadius: 2,
  },
  legendLabel: {
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
  gridShell: {
    width: '100%',
    borderRadius: radii.sm,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
  },
  weekRow: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.strokeStrong,
    backgroundColor: colors.backgroundElevated,
  },
  weekLabel: {
    width: CELL_W,
    textAlign: 'center',
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    paddingVertical: space[4],
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: CELL_W,
    minHeight: 72,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.background,
    paddingHorizontal: 2,
    paddingTop: 3,
    paddingBottom: 2,
  },
  dayEmpty: {
    backgroundColor: colors.backgroundElevated,
    opacity: 0.45,
  },
  dayActive: {
    backgroundColor: colors.surface,
  },
  dayToday: {
    backgroundColor: colors.primarySoft,
  },
  dayNum: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    color: colors.textSoft,
    marginBottom: 1,
    paddingHorizontal: 1,
  },
  dayNumToday: {
    color: colors.primaryBright,
  },
  amountStack: {
    gap: 0,
    flex: 1,
    justifyContent: 'flex-start',
  },
  dayLine: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
    lineHeight: 11,
    letterSpacing: -0.2,
  },
});
