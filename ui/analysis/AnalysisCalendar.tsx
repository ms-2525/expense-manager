import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import { runOnJS } from 'react-native-reanimated';

import type {
  AnalysisLine,
  CalendarDayCell,
  CalendarSummaryKey,
} from '@/domain/analysis';
import {
  calendarMetricKindPhrase,
  DEFAULT_CALENDAR_METRIC_VIEW,
  monthHasCalendarActivity,
  sumCalendarMonth,
  sumCalendarTypeKpis,
  type CalendarMetricView,
} from '@/domain/analysis/calendarView';
import type { AmountDisplayFormat } from '@/domain/money';
import { formatYearMonthLabel, pad2 } from '@/domain/dates';
import { AppPressable } from '@/ui/components/AppPressable';
import { EmptyState } from '@/ui/components/EmptyState';
import { lockLandscape } from '@/ui/orientation/screenOrientation';
import { colors, iconSize, radii, space } from '@/ui/theme/tokens';

import { AnalysisCalendarChrome } from './AnalysisCalendarChrome';
import { AnalysisCalendarGrid } from './AnalysisCalendarGrid';
import { AnalysisCalendarLandscape } from './AnalysisCalendarLandscape';
import { buildCalendarSummaryItems } from './calendarChrome';
import { landscapeOverlayBackAction } from './calendarSheetHost';
import { useCalendarLandscapeLock } from './useCalendarLandscapeLock';

/** Horizontal swipe past this (px) changes month. */
const MONTH_SWIPE_DX = 48;
/** Or fling velocity (px/s) past this. */
const MONTH_SWIPE_VX = 500;

type Props = {
  calYear: number;
  calMonth: number;
  calCells: CalendarDayCell[];
  /** Month lines — Type KPI Inflow / Outflow / Net + counts. */
  calendarLines: readonly AnalysisLine[];
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  onPrev: () => void;
  onNext: () => void;
  onDayPress: (day: number) => void;
  onSummaryPress?: (key: CalendarSummaryKey) => void;
  /** Period + account/category chips — shown again on the landscape rail. */
  scopeChrome?: ReactNode;
  landscape: boolean;
  onLandscapeChange: (active: boolean) => void;
  /** Hosted transaction list for the 75% pane (no nested Modal). */
  landscapePanel?: ReactNode;
  onLandscapePanelDismiss?: () => void;
};

/**
 * Cash-flow calendar — month grid with Type (default) / Cash flow views.
 * Portrait cells use ungrouped digits; landscape uses Settings grouping.
 */
export function AnalysisCalendar({
  calYear,
  calMonth,
  calCells,
  calendarLines,
  currencySymbol,
  amountDisplayFormat,
  onPrev,
  onNext,
  onDayPress,
  onSummaryPress,
  scopeChrome,
  landscape,
  onLandscapeChange,
  landscapePanel,
  onLandscapePanelDismiss,
}: Props) {
  const [view, setView] = useState<CalendarMetricView>(
    DEFAULT_CALENDAR_METRIC_VIEW,
  );
  useCalendarLandscapeLock(landscape);
  useFocusEffect(
    useCallback(() => {
      return () => onLandscapeChange(false);
    }, [onLandscapeChange]),
  );

  const monthTotals = useMemo(
    () => sumCalendarMonth(calCells, view),
    [calCells, view],
  );
  const typeKpis = useMemo(
    () =>
      sumCalendarTypeKpis(calendarLines, {
        year: calYear,
        month: calMonth,
      }),
    [calendarLines, calYear, calMonth],
  );
  const hasAnyActivity = monthHasCalendarActivity(monthTotals);
  const monthTitle = formatYearMonthLabel(`${calYear}-${pad2(calMonth)}`);
  const summaryItems = useMemo(
    () =>
      buildCalendarSummaryItems(
        view,
        monthTotals,
        currencySymbol,
        amountDisplayFormat,
        typeKpis,
      ),
    [view, monthTotals, currencySymbol, amountDisplayFormat, typeKpis],
  );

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

  const handleLandscapeBack = () => {
    if (landscapeOverlayBackAction(landscapePanel != null) === 'dismiss-sheet') {
      onLandscapePanelDismiss?.();
      return;
    }
    onLandscapeChange(false);
  };

  const handleMonthStep = (step: () => void) => {
    if (landscape && landscapePanel != null) {
      onLandscapePanelDismiss?.();
    }
    step();
  };

  const chrome = (opts?: { extraRight?: ReactNode; narrow?: boolean }) => (
    <AnalysisCalendarChrome
      monthTitle={monthTitle}
      hasAnyActivity={hasAnyActivity}
      activeDays={monthTotals.activeDays}
      view={view}
      setView={setView}
      summaryItems={summaryItems}
      onPrev={() => handleMonthStep(onPrev)}
      onNext={() => handleMonthStep(onNext)}
      onSummaryPress={onSummaryPress}
      extraRight={opts?.extraRight}
      narrow={opts?.narrow === true}
    />
  );

  const grid = (layoutMode: 'portrait' | 'landscape') => {
    if (hasAnyActivity) {
      return (
        <AnalysisCalendarGrid
          calCells={calCells}
          view={view}
          amountGrouping={layoutMode === 'landscape'}
          amountDisplayFormat={amountDisplayFormat}
          layout={layoutMode}
          onDayPress={onDayPress}
        />
      );
    }
    const kind = calendarMetricKindPhrase(view);
    return (
      <EmptyState
        icon="calendar-outline"
        title={`No ${kind} this month`}
        body={`No ${kind} in this month for the current account and category filters. Switch view, swipe months, clear the category chip, or add transactions.`}
      />
    );
  };

  return (
    <>
      {/*
        Native-stack screens can miss the app-root GH context (same class as
        RN Modal). Landscape overlay already wraps its own root; portrait swipe
        must too or GestureDetector throws in dev.
      */}
      <GestureHandlerRootView style={styles.swipeRoot}>
        <GestureDetector gesture={monthSwipe}>
          <View
            style={styles.container}
            accessibilityHint="Swipe left or right to change month"
          >
            {chrome({
              extraRight: (
                <AppPressable
                  accessibilityRole="button"
                  accessibilityLabel="Open horizontal calendar"
                  style={styles.iconBtn}
                  onPress={() => {
                    void lockLandscape().finally(() => onLandscapeChange(true));
                  }}
                  hitSlop={4}
                >
                  <Ionicons
                    name="phone-landscape-outline"
                    size={iconSize.chevron}
                    color={colors.textPrimary}
                  />
                </AppPressable>
              ),
            })}
            {grid('portrait')}
          </View>
        </GestureDetector>
      </GestureHandlerRootView>

      <AnalysisCalendarLandscape
        visible={landscape}
        scopeChrome={scopeChrome}
        railChrome={chrome({ narrow: true })}
        grid={grid('landscape')}
        panel={landscapePanel}
        onClose={handleLandscapeBack}
      />
    </>
  );
}

const styles = StyleSheet.create({
  swipeRoot: {
    alignSelf: 'stretch',
  },
  container: {
    paddingTop: space[2],
    gap: space[8],
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
});
