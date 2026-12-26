/**
 * Month nav, Type/Cash-flow pills, Type KPI matrix / cash-flow chips.
 * Shared by portrait calendar and the landscape rail.
 * Type view (wide): Inflow / Outflow / Net × Income / Expense / Investment.
 * Cash-flow view (and the narrow landscape rail): colour-key chips.
 */

import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { CalendarMetricView } from '@/domain/analysis';
import { calendarMetricKindPhrase } from '@/domain/analysis';
import { AppPressable } from '@/ui/components/AppPressable';
import {
  colors,
  fonts,
  fontSize,
  iconSize,
  radii,
  space,
  textStyles,
} from '@/ui/theme/tokens';

import {
  calendarTypeKpiMatrixFromItems,
  type CalendarSummaryItem,
} from './calendarChrome';
import { AnalysisCalendarTypeKpiMatrix } from './AnalysisCalendarTypeKpiMatrix';

const VIEW_OPTIONS: ReadonlyArray<{
  id: CalendarMetricView;
  label: string;
}> = [
  { id: 'type', label: 'Type' },
  { id: 'cashflow', label: 'Cash flow' },
];

type ChromeProps = {
  monthTitle: string;
  hasAnyActivity: boolean;
  activeDays: number;
  view: CalendarMetricView;
  setView: (next: CalendarMetricView) => void;
  summaryItems: CalendarSummaryItem[];
  onPrev: () => void;
  onNext: () => void;
  onSummaryPress?: (key: CalendarSummaryItem['key']) => void;
  extraRight?: ReactNode;
  /** Landscape rail is too narrow for the Type matrix — keep chips. */
  narrow?: boolean;
};

export function AnalysisCalendarChrome({
  monthTitle,
  hasAnyActivity,
  activeDays,
  view,
  setView,
  summaryItems,
  onPrev,
  onNext,
  onSummaryPress,
  extraRight,
  narrow = false,
}: ChromeProps) {
  const kind = calendarMetricKindPhrase(view);
  const typeMatrix =
    !narrow ? calendarTypeKpiMatrixFromItems(summaryItems) : null;
  return (
    <>
      <View style={styles.nav}>
        <AppPressable
          accessibilityRole="button"
          accessibilityLabel="Previous month"
          style={({ pressed }) => [styles.navBtn, pressed && styles.pressed]}
          onPress={onPrev}
          hitSlop={4}
        >
          <Ionicons name="chevron-back" size={iconSize.header} color={colors.textPrimary} />
        </AppPressable>
        <View style={styles.navCenter}>
          <Text style={styles.navTitle}>{monthTitle}</Text>
          <Text style={styles.navSub}>
            {hasAnyActivity
              ? `${activeDays} day${activeDays !== 1 ? 's' : ''} with ${kind}`
              : `No ${kind} this month`}
          </Text>
        </View>
        <AppPressable
          accessibilityRole="button"
          accessibilityLabel="Next month"
          style={({ pressed }) => [styles.navBtn, pressed && styles.pressed]}
          onPress={onNext}
          hitSlop={4}
        >
          <Ionicons name="chevron-forward" size={iconSize.header} color={colors.textPrimary} />
        </AppPressable>
      </View>

      <View style={styles.toggleRow}>
        <View style={styles.pillRow}>
          {VIEW_OPTIONS.map((opt) => {
            const on = view === opt.id;
            return (
              <AppPressable
                key={opt.id}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                accessibilityLabel={`${opt.label} view`}
                style={({ pressed }) => [
                  styles.pill,
                  on && styles.pillOn,
                  pressed && styles.pressed,
                ]}
                onPress={() => setView(opt.id)}
              >
                <Text style={[styles.pillText, on && styles.pillTextOn]}>
                  {opt.label}
                </Text>
              </AppPressable>
            );
          })}
        </View>
        {extraRight}
      </View>

      {typeMatrix ? (
        <AnalysisCalendarTypeKpiMatrix
          matrix={typeMatrix}
          onColumnPress={onSummaryPress}
        />
      ) : summaryItems.length > 0 ? (
        <View style={styles.summaryRow}>
          {summaryItems.map((item) => (
            <AppPressable
              key={item.key}
              accessibilityRole="button"
              accessibilityLabel={`Show ${item.label} transactions for this month`}
              disabled={!onSummaryPress}
              style={({ pressed }) => [
                styles.summaryChip,
                { backgroundColor: item.soft },
                narrow && styles.summaryChipNarrow,
                pressed && onSummaryPress && styles.pressed,
              ]}
              onPress={() => onSummaryPress?.(item.key)}
            >
              <View style={styles.summaryTitleRow}>
                <View
                  style={[styles.summaryDot, { backgroundColor: item.solid }]}
                />
                <Text style={styles.summaryLabel}>{item.label}</Text>
              </View>
              {item.detailLines && item.detailLines.length > 0 ? (
                item.detailLines.map((line) => (
                  <View key={line.label} style={styles.detailRow}>
                    <Text style={styles.detailLabel}>{line.label}</Text>
                    <Text
                      style={[styles.detailAmount, { color: line.color }]}
                      numberOfLines={1}
                    >
                      {line.amountText} ({line.count})
                    </Text>
                  </View>
                ))
              ) : (
                <Text
                  style={[styles.summaryAmount, { color: item.solid }]}
                  numberOfLines={1}
                >
                  {item.text}
                </Text>
              )}
            </AppPressable>
          ))}
        </View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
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
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[6],
  },
  pillRow: {
    flex: 1,
    flexDirection: 'row',
    gap: space[4],
  },
  pill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: space[6],
    paddingHorizontal: space[8],
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
  },
  pillOn: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primaryInk,
  },
  pillText: {
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
  pillTextOn: {
    color: colors.textPrimary,
    fontFamily: fonts.semibold,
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
    gap: space[4],
    paddingVertical: space[6],
    paddingHorizontal: space[8],
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
  },
  summaryChipNarrow: {
    flexBasis: '100%',
    minWidth: 0,
  },
  summaryTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[6],
    minWidth: 0,
  },
  summaryDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    flexShrink: 0,
  },
  summaryLabel: {
    flexShrink: 1,
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
  summaryAmount: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: space[6],
    minWidth: 0,
  },
  detailLabel: {
    flexShrink: 0,
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
  detailAmount: {
    flex: 1,
    minWidth: 0,
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    textAlign: 'right',
  },
  pressed: {
    opacity: 0.85,
  },
});
