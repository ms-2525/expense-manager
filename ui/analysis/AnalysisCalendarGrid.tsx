/**
 * Month grid for the cash-flow calendar.
 * Portrait: wrap 7-col grid. Landscape: week rows with a 3-line min height
 * (scroll when a 6-week month cannot fit).
 */

import { ScrollView, StyleSheet, Text, View } from 'react-native';

import type { CalendarDayCell, CalendarMetricView } from '@/domain/analysis';
import {
  calendarCellHasActivity,
  calendarCellLines,
  calendarCellNetMinor,
  formatCalendarCellAmount,
} from '@/domain/analysis';
import type { AmountDisplayFormat } from '@/domain/money';
import { AppPressable } from '@/ui/components/AppPressable';
import {
  colors,
  fonts,
  fontSize,
  moneyFlow,
  radii,
  space,
} from '@/ui/theme/tokens';

import {
  CALENDAR_INFLOW_SOFT,
  CALENDAR_LINE_COLOR,
  CALENDAR_NEUTRAL_SOFT,
  CALENDAR_OUTFLOW_SOFT,
} from './calendarChrome';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const CELL_W = `${100 / 7}%` as const;
/** Day number + 3 Type lines. Landscape weeks must not shrink below this. */
const LANDSCAPE_CELL_MIN_HEIGHT = 88;

type Props = {
  calCells: CalendarDayCell[];
  view: CalendarMetricView;
  /** true = Settings grouping (landscape); false = no commas (portrait). */
  amountGrouping: boolean;
  amountDisplayFormat: AmountDisplayFormat;
  layout: 'portrait' | 'landscape';
  onDayPress: (day: number) => void;
};

function chunkWeeks(cells: CalendarDayCell[]): CalendarDayCell[][] {
  const weeks: CalendarDayCell[][] = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }
  return weeks;
}

function DayCell({
  cell,
  index,
  view,
  amountGrouping,
  amountDisplayFormat,
  grow,
  onDayPress,
}: {
  cell: CalendarDayCell;
  index: number;
  view: CalendarMetricView;
  amountGrouping: boolean;
  amountDisplayFormat: AmountDisplayFormat;
  grow: boolean;
  onDayPress: (day: number) => void;
}) {
  if (cell.isEmpty) {
    return (
      <View
        key={`e-${index}`}
        style={[styles.dayCell, styles.dayEmpty, grow && styles.dayCellGrow]}
      />
    );
  }

  const hasActivity = calendarCellHasActivity(cell, view);
  const net = calendarCellNetMinor(cell, view);
  const softBg = !hasActivity
    ? undefined
    : net > 0
      ? CALENDAR_INFLOW_SOFT
      : net < 0
        ? CALENDAR_OUTFLOW_SOFT
        : CALENDAR_NEUTRAL_SOFT;
  const accent = !hasActivity
    ? undefined
    : net > 0
      ? moneyFlow.income.solid
      : net < 0
        ? moneyFlow.expense.solid
        : colors.textMuted;

  const lines = calendarCellLines(cell, view).map((ln) => {
    const text = formatCalendarCellAmount(ln.signedMinor, {
      grouping: amountGrouping,
      amountDisplayFormat,
    });
    return {
      key: ln.key,
      text,
      color: CALENDAR_LINE_COLOR[ln.key],
      a11y: `${ln.key} ${text}`,
    };
  });

  const a11yLabel = hasActivity
    ? `Day ${cell.day}, ${lines.map((l) => l.a11y).join(', ')}`
    : `Day ${cell.day}`;

  return (
    <AppPressable
      key={`d-${cell.day}`}
      accessibilityRole="button"
      accessibilityLabel={a11yLabel}
      style={({ pressed }) => [
        styles.dayCell,
        grow && styles.dayCellGrow,
        hasActivity && styles.dayActive,
        softBg != null ? { backgroundColor: softBg } : null,
        accent != null ? { borderLeftColor: accent, borderLeftWidth: 1 } : null,
        cell.isToday && !hasActivity && styles.dayToday,
        pressed && styles.pressed,
      ]}
      onPress={() => onDayPress(cell.day)}
    >
      <View style={styles.dayHead}>
        <View
          style={[styles.dayNumWrap, cell.isToday && styles.dayNumWrapToday]}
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
                style={[styles.flowDot, { backgroundColor: ln.color }]}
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
              grow && styles.dayLineWide,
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
}

export function AnalysisCalendarGrid({
  calCells,
  view,
  amountGrouping,
  amountDisplayFormat,
  layout,
  onDayPress,
}: Props) {
  const grow = layout === 'landscape';
  const weeks = grow ? chunkWeeks(calCells) : [calCells];

  return (
    <View style={[styles.gridShell, grow && styles.gridShellGrow]}>
      <View style={styles.weekRow}>
        {WEEKDAYS.map((w) => (
          <Text key={w} style={styles.weekLabel}>
            {w}
          </Text>
        ))}
      </View>
      {grow ? (
        <ScrollView
          style={styles.weekStack}
          contentContainerStyle={styles.weekStackInner}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {weeks.map((week, wi) => (
            <View key={`w-${wi}`} style={styles.weekFlex}>
              {week.map((cell, i) => (
                <DayCell
                  key={cell.isEmpty ? `e-${wi}-${i}` : `d-${cell.day}`}
                  cell={cell}
                  index={wi * 7 + i}
                  view={view}
                  amountGrouping={amountGrouping}
                  amountDisplayFormat={amountDisplayFormat}
                  grow
                  onDayPress={onDayPress}
                />
              ))}
            </View>
          ))}
        </ScrollView>
      ) : (
        <View style={styles.grid}>
          {calCells.map((cell, i) => (
            <DayCell
              key={cell.isEmpty ? `e-${i}` : `d-${cell.day}`}
              cell={cell}
              index={i}
              view={view}
              amountGrouping={amountGrouping}
              amountDisplayFormat={amountDisplayFormat}
              grow={false}
              onDayPress={onDayPress}
            />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  gridShell: {
    width: '100%',
    borderRadius: radii.md,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
  },
  gridShellGrow: {
    flex: 1,
    minHeight: 0,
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
  weekStack: {
    flex: 1,
    minHeight: 0,
  },
  weekStackInner: {
    flexGrow: 1,
  },
  weekFlex: {
    flexGrow: 1,
    flexShrink: 0,
    flexDirection: 'row',
    minHeight: LANDSCAPE_CELL_MIN_HEIGHT,
  },
  dayCell: {
    width: CELL_W,
    minHeight: 78,
    overflow: 'hidden',
    borderRightWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.background,
    paddingHorizontal: 1,
    paddingTop: 3,
    paddingBottom: 2,
  },
  dayCellGrow: {
    minHeight: LANDSCAPE_CELL_MIN_HEIGHT,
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
    marginBottom: 1,
    minHeight: 16,
    gap: 1,
  },
  dayNumWrap: {
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  dayNumWrapToday: {
    backgroundColor: colors.primaryInk,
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
    fontSize: fontSize.xs,
    lineHeight: 12,
    letterSpacing: -0.3,
  },
  dayLineSolo: {
    fontSize: fontSize.xs,
    lineHeight: 13,
  },
  dayLineWide: {
    fontSize: fontSize.xs,
    lineHeight: 14,
    letterSpacing: 0,
  },
  pressed: {
    opacity: 0.85,
  },
});
