import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { runOnJS } from 'react-native-reanimated';

import type { CalendarDayCell } from '@/domain/analysis';
import {
  formatMinorAmountDense,
  formatMoneyMinor,
  type AmountDisplayFormat,
} from '@/domain/money';
import { AppPressable } from '@/ui/components/AppPressable';
import { EmptyState } from '@/ui/components/EmptyState';
import {
  colors,
  fonts,
  fontSize,
  moneyFlow,
  radii,
  space,
  textStyles,
} from '@/ui/theme/tokens';

import { analysisPanelStyles } from './analysisPanelStyles';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** 7 equal columns — full width of Screen content. */
const CELL_W = `${100 / 7}%` as const;

/** Horizontal swipe past this (px) changes month. */
const MONTH_SWIPE_DX = 48;
/** Or fling velocity (px/s) past this. */
const MONTH_SWIPE_VX = 500;

/** Stronger washes than global soft — activity days must not look empty. */
const INFLOW_SOFT = 'rgba(61, 222, 122, 0.26)';
const OUTFLOW_SOFT = 'rgba(255, 122, 138, 0.28)';

type Props = {
  calYear: number;
  calMonth: number;
  calCells: CalendarDayCell[];
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  onPrev: () => void;
  onNext: () => void;
  onDayPress: (day: number) => void;
};

/** Full digits with cash-flow sign — no k/L/Cr. */
function formatSignedDense(
  signedMinor: number,
  amountDisplayFormat: AmountDisplayFormat,
): string {
  if (signedMinor === 0) return '0';
  const body = formatMinorAmountDense(signedMinor, amountDisplayFormat);
  return signedMinor > 0 ? `+${body}` : `-${body}`;
}

function cellHasActivity(cell: CalendarDayCell): boolean {
  return cell.inflowMinor > 0 || cell.outflowMinor > 0;
}

function sumMonthCells(calCells: readonly CalendarDayCell[]) {
  let inflow = 0;
  let outflow = 0;
  let activeDays = 0;
  for (const c of calCells) {
    if (c.isEmpty) continue;
    if (cellHasActivity(c)) activeDays += 1;
    inflow += c.inflowMinor;
    outflow += c.outflowMinor;
  }
  return { inflow, outflow, net: inflow - outflow, activeDays };
}

/**
 * Cash-flow calendar — full-width month grid.
 * Cell amounts are signed cash flow (+ inflow / − outflow), full digits.
 */
export function AnalysisCalendar({
  calYear,
  calMonth,
  calCells,
  currencySymbol,
  amountDisplayFormat,
  onPrev,
  onNext,
  onDayPress,
}: Props) {
  const monthTotals = useMemo(() => sumMonthCells(calCells), [calCells]);

  const hasAnyActivity =
    monthTotals.inflow > 0 || monthTotals.outflow > 0;

  const monthTitle = format(new Date(calYear, calMonth - 1, 1), 'MMMM yyyy');

  /**
   * Horizontal pan → prev/next month. activeOffsetX + failOffsetY so the
   * parent vertical ScrollView still scrolls; day taps stay pressable.
   */
  const monthSwipe = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-20, 20])
        .failOffsetY([-14, 14])
        .onEnd((e) => {
          'worklet';
          const { translationX: dx, velocityX: vx } = e;
          if (dx > MONTH_SWIPE_DX || vx > MONTH_SWIPE_VX) {
            runOnJS(onPrev)();
          } else if (dx < -MONTH_SWIPE_DX || vx < -MONTH_SWIPE_VX) {
            runOnJS(onNext)();
          }
        }),
    [onPrev, onNext],
  );

  const summaryItems = [
    monthTotals.inflow > 0
      ? {
          key: 'inflow' as const,
          label: 'Inflow',
          solid: moneyFlow.income.solid,
          soft: INFLOW_SOFT,
          text: formatMoneyMinor(
            monthTotals.inflow,
            currencySymbol,
            amountDisplayFormat,
          ).text,
        }
      : null,
    monthTotals.outflow > 0
      ? {
          key: 'outflow' as const,
          label: 'Outflow',
          solid: moneyFlow.expense.solid,
          soft: OUTFLOW_SOFT,
          text: formatMoneyMinor(
            monthTotals.outflow,
            currencySymbol,
            amountDisplayFormat,
          ).text,
        }
      : null,
    monthTotals.net !== 0
      ? {
          key: 'net' as const,
          label: 'Net',
          solid:
            monthTotals.net > 0
              ? moneyFlow.income.solid
              : moneyFlow.expense.solid,
          soft: monthTotals.net > 0 ? INFLOW_SOFT : OUTFLOW_SOFT,
          text: formatMoneyMinor(
            monthTotals.net,
            currencySymbol,
            amountDisplayFormat,
          ).text,
        }
      : null,
  ].filter((x): x is NonNullable<typeof x> => x != null);

  return (
    <GestureDetector gesture={monthSwipe}>
      <View
        style={styles.container}
        accessibilityHint="Swipe left or right to change month"
      >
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
            <Text style={styles.navTitle}>{monthTitle}</Text>
            <Text style={styles.navSub}>
              {hasAnyActivity
                ? `${monthTotals.activeDays} day${monthTotals.activeDays !== 1 ? 's' : ''} with cash flow · swipe months · tap a day`
                : 'No cash flow this month · swipe or use arrows'}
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

        {hasAnyActivity ? (
          <View style={styles.summaryRow}>
            {summaryItems.map((item) => (
              <View
                key={item.key}
                style={[styles.summaryChip, { backgroundColor: item.soft }]}
              >
                <View
                  style={[styles.summaryDot, { backgroundColor: item.solid }]}
                />
                <View style={styles.summaryTextCol}>
                  <Text style={styles.summaryLabel}>{item.label}</Text>
                  <Text
                    style={[styles.summaryAmount, { color: item.solid }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.7}
                  >
                    {item.text}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        ) : null}

        <View style={analysisPanelStyles.legend}>
          <View style={analysisPanelStyles.legendItem}>
            <View
              style={[
                analysisPanelStyles.swatch,
                { backgroundColor: moneyFlow.income.solid },
              ]}
            />
            <Text style={analysisPanelStyles.legendLabel}>+ Inflow</Text>
          </View>
          <View style={analysisPanelStyles.legendItem}>
            <View
              style={[
                analysisPanelStyles.swatch,
                { backgroundColor: moneyFlow.expense.solid },
              ]}
            />
            <Text style={analysisPanelStyles.legendLabel}>− Outflow</Text>
          </View>
        </View>

        {!hasAnyActivity ? (
          <EmptyState
            icon="calendar-outline"
            title="No cash flow this month"
            body="No cash flow in this month for the current account and category filters. Swipe months, clear the category chip, or add transactions."
          />
        ) : (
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

                const hasActivity = cellHasActivity(cell);
                const net = cell.netMinor;
                // Soft wash from net polarity (mixed days use net).
                const softBg =
                  !hasActivity
                    ? undefined
                    : net > 0
                      ? INFLOW_SOFT
                      : net < 0
                        ? OUTFLOW_SOFT
                        : 'rgba(154, 171, 204, 0.22)';
                const accent =
                  !hasActivity
                    ? undefined
                    : net > 0
                      ? moneyFlow.income.solid
                      : net < 0
                        ? moneyFlow.expense.solid
                        : '#9aabcc';

                // Show +inflow and −outflow lines when present (not raw type sums).
                const lines: {
                  key: string;
                  text: string;
                  color: string;
                  a11y: string;
                }[] = [];
                if (cell.inflowMinor > 0) {
                  const text = formatSignedDense(
                    cell.inflowMinor,
                    amountDisplayFormat,
                  );
                  lines.push({
                    key: 'in',
                    text,
                    color: moneyFlow.income.solid,
                    a11y: `Inflow ${text}`,
                  });
                }
                if (cell.outflowMinor > 0) {
                  const text = formatSignedDense(
                    -cell.outflowMinor,
                    amountDisplayFormat,
                  );
                  lines.push({
                    key: 'out',
                    text,
                    color: moneyFlow.expense.solid,
                    a11y: `Outflow ${text}`,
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
                      softBg != null ? { backgroundColor: softBg } : null,
                      accent != null
                        ? { borderLeftColor: accent, borderLeftWidth: 2 }
                        : null,
                      cell.isToday && !hasActivity && styles.dayToday,
                    ]}
                    onPress={() => onDayPress(cell.day)}
                  >
                    <View style={styles.dayHead}>
                      <View
                        style={[
                          styles.dayNumWrap,
                          cell.isToday && styles.dayNumWrapToday,
                        ]}
                      >
                        <Text
                          style={[
                            styles.dayNum,
                            hasActivity && styles.dayNumActive,
                            cell.isToday && styles.dayNumToday,
                          ]}
                        >
                          {cell.day}
                        </Text>
                      </View>
                      {hasActivity ? (
                        <View style={styles.flowDots}>
                          {lines.map((ln) => (
                            <View
                              key={`dot-${ln.key}`}
                              style={[
                                styles.flowDot,
                                { backgroundColor: ln.color },
                              ]}
                            />
                          ))}
                        </View>
                      ) : null}
                    </View>
                    <View style={styles.amountStack}>
                      {lines.map((ln) => (
                        <Text
                          key={ln.key}
                          style={[
                            styles.dayLine,
                            lines.length === 1 && styles.dayLineSolo,
                            { color: ln.color },
                          ]}
                          numberOfLines={1}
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
        )}
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: space[2],
    gap: space[8],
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
    borderWidth: 1.5,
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
    textAlign: 'center',
  },
  summaryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space[6],
  },
  summaryChip: {
    flexGrow: 1,
    flexBasis: '30%',
    minWidth: 96,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[6],
    paddingVertical: space[6],
    paddingHorizontal: space[8],
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
  },
  summaryDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  summaryTextCol: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  summaryLabel: {
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
  summaryAmount: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
  },
  gridShell: {
    width: '100%',
    borderRadius: radii.md,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
  },
  weekRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: colors.strokeStrong,
    backgroundColor: colors.backgroundElevated,
  },
  weekLabel: {
    width: CELL_W,
    textAlign: 'center',
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    paddingVertical: space[5],
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: CELL_W,
    minHeight: 86,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.background,
    paddingHorizontal: 3,
    paddingTop: 4,
    paddingBottom: 3,
  },
  dayEmpty: {
    backgroundColor: colors.backgroundElevated,
    opacity: 0.4,
  },
  dayActive: {
    backgroundColor: colors.surface,
  },
  dayToday: {
    backgroundColor: colors.primarySoft,
  },
  dayHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
    minHeight: 16,
    gap: 2,
  },
  dayNumWrap: {
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  dayNumWrapToday: {
    backgroundColor: colors.primary,
  },
  dayNum: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
  dayNumActive: {
    color: colors.textPrimary,
  },
  dayNumToday: {
    color: colors.textPrimary,
  },
  flowDots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    flexShrink: 0,
  },
  flowDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  amountStack: {
    gap: 1,
    flex: 1,
    justifyContent: 'flex-start',
  },
  dayLine: {
    fontFamily: fonts.semibold,
    fontSize: 10,
    lineHeight: 12,
    letterSpacing: -0.2,
  },
  dayLineSolo: {
    fontSize: fontSize.xs,
    lineHeight: 13,
  },
});
