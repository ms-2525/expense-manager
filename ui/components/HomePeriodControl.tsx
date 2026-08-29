/**
 * Home period control: full-width field + mode dropdown + `<` · label · `>` steppers.
 *
 * Always shows the active window label and opens the mode sheet — independent of
 * accounts or transactions.
 *
 * Android layout (learned the hard way):
 * - Outer shell is a View (chrome + row of step | mode | step).
 * - Mode press is SelectField-shaped: a flex slot View, then AppPressable with
 *   **static** width/height 100% + flexDirection row (not flex:1 on Pressable,
 *   not absolute empty overlays, not style-as-function for layout props).
 * - Steppers are siblings so they only step.
 */

import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import {
  assertCustomRange,
  homePeriodCanStep,
  homePeriodModeTitle,
  isoToLocalDate,
  todayIsoLocal,
  type DateDisplayFormat,
  type HomePeriodDataBounds,
  type HomePeriodMode,
  type HomePeriodState,
} from '@/domain/dates';
import { Button } from '@/ui/components/Button';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { DateField } from '@/ui/components/DateField';
import { fieldStyles } from '@/ui/components/fieldStyles';
import { selectSheetStyles } from '@/ui/components/selectSheetStyles';
import { HOME_PERIOD_OPTIONS } from '@/ui/hooks/useHomeOverview';
import {
  colors,
  fonts,
  fontSize,
  iconSize,
  layout,
  radii,
  space,
  textStyles,
} from '@/ui/theme/tokens';

type HomePeriodControlProps = {
  period: HomePeriodState;
  periodLabel: string;
  dateDisplayFormat: DateDisplayFormat;
  /** Books span — blocks empty past / future in steppers + custom pickers. */
  dataBounds: HomePeriodDataBounds;
  canStepBack: boolean;
  canStepForward: boolean;
  onSelectMode: (mode: HomePeriodMode) => void;
  onStep: (direction: 1 | -1) => void;
  onCustomRange: (startIso: string, endIso: string) => void;
};

/** Short hint under each mode in the sheet (not the live window). */
const MODE_HINTS: Record<HomePeriodMode, string> = {
  day: 'One calendar day',
  week: 'Monday–Sunday week',
  month: 'Calendar month',
  year: 'From your FY start month',
  custom: 'Pick start and end · max 360 days',
  all_time: 'No date filter · full history',
};

export function HomePeriodControl({
  period,
  periodLabel,
  dateDisplayFormat,
  dataBounds,
  canStepBack,
  canStepForward,
  onSelectMode,
  onStep,
  onCustomRange,
}: HomePeriodControlProps) {
  const [modeOpen, setModeOpen] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [draftStart, setDraftStart] = useState(todayIsoLocal());
  const [draftEnd, setDraftEnd] = useState(todayIsoLocal());
  const [customError, setCustomError] = useState<string | null>(null);

  const canStep = homePeriodCanStep(period);
  const modeTitle = homePeriodModeTitle(period.mode);
  const labelText = periodLabel.trim() || modeTitle;
  const minDate = isoToLocalDate(dataBounds.minIso);
  const maxDate = isoToLocalDate(dataBounds.maxIso);

  function clampDraftIso(iso: string): string {
    if (iso < dataBounds.minIso) return dataBounds.minIso;
    if (iso > dataBounds.maxIso) return dataBounds.maxIso;
    return iso;
  }

  function openModeSheet() {
    setModeOpen(true);
  }

  function openCustomEditor() {
    if (period.mode === 'custom') {
      setDraftStart(clampDraftIso(period.startIso));
      setDraftEnd(clampDraftIso(period.endIso));
    } else {
      // Prefer today when inside books; otherwise land on latest data day.
      const today = todayIsoLocal();
      const seed = clampDraftIso(today);
      setDraftStart(seed);
      setDraftEnd(seed);
    }
    setCustomError(null);
    setCustomOpen(true);
  }

  function handlePickMode(mode: HomePeriodMode) {
    setModeOpen(false);
    if (mode === 'custom') {
      openCustomEditor();
      return;
    }
    onSelectMode(mode);
  }

  function applyCustom() {
    try {
      const range = assertCustomRange(draftStart, draftEnd);
      onCustomRange(range.startIso, range.endIso);
      setCustomOpen(false);
      setCustomError(null);
    } catch (e) {
      setCustomError(
        e instanceof Error ? e.message : 'Invalid custom range.',
      );
    }
  }

  return (
    <>
      <View style={styles.wrap} collapsable={false}>
        <View collapsable={false} style={styles.fieldShell}>
          {canStep ? (
            canStepBack ? (
              <AppPressable
                accessibilityRole="button"
                accessibilityLabel="Previous period"
                hitSlop={4}
                onPress={() => onStep(-1)}
                style={styles.stepPress}
              >
                <Ionicons
                  name="chevron-back"
                  size={iconSize.header}
                  color={colors.textPrimary}
                />
              </AppPressable>
            ) : (
              // Same width as the chevron hit target so the centre field does not shift.
              <View style={styles.stepPress} pointerEvents="none" />
            )
          ) : null}

          {/*
            Flex lives on the slot View. Pressable is width/height 100% with a
            static style (SelectField pattern) so Android paints + hits the row.
          */}
          <View style={styles.modeSlot} collapsable={false}>
            <AppPressable
              accessibilityRole="button"
              accessibilityLabel={`Period: ${modeTitle}, ${labelText}. Change period mode`}
              accessibilityState={{ expanded: modeOpen }}
              onPress={openModeSheet}
              style={styles.modePress}
            >
              <Ionicons
                name="calendar-outline"
                size={iconSize.calendar}
                color={colors.primaryInk}
                style={styles.calendarIcon}
              />
              <Text
                style={styles.periodLabel}
                numberOfLines={1}
                ellipsizeMode="clip"
                adjustsFontSizeToFit
                minimumFontScale={0.88}
              >
                {labelText}
              </Text>
              <Ionicons
                name="chevron-down"
                size={iconSize.chevron}
                color={colors.textMuted}
                style={styles.chevron}
              />
            </AppPressable>
          </View>

          {canStep ? (
            canStepForward ? (
              <AppPressable
                accessibilityRole="button"
                accessibilityLabel="Next period"
                hitSlop={4}
                onPress={() => onStep(1)}
                style={styles.stepPress}
              >
                <Ionicons
                  name="chevron-forward"
                  size={iconSize.header}
                  color={colors.textPrimary}
                />
              </AppPressable>
            ) : (
              // Same width as the chevron hit target so the centre field does not shift.
              <View style={styles.stepPress} pointerEvents="none" />
            )
          ) : null}
        </View>
      </View>

      <CenteredOverlay
        visible={modeOpen}
        onDismiss={() => setModeOpen(false)}
        bodyStyle={selectSheetStyles.sheet}
      >
        <Text style={selectSheetStyles.sheetTitle}>Period</Text>
        <Text style={selectSheetStyles.sheetHint}>
          Choose how the window is shaped. Use ‹ › on Home to step through
          windows.
        </Text>
        {HOME_PERIOD_OPTIONS.map((opt) => {
          const selected = period.mode === opt.key;
          return (
            <AppPressable
              key={opt.key}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={`${opt.title}. ${MODE_HINTS[opt.key]}`}
              onPress={() => handlePickMode(opt.key)}
              style={[
                selectSheetStyles.sheetRow,
                selected && selectSheetStyles.sheetRowSelected,
              ]}
            >
              <View style={styles.sheetRowBody}>
                <Text
                  style={[
                    selectSheetStyles.sheetRowLabel,
                    selected && selectSheetStyles.sheetRowLabelSelected,
                  ]}
                  numberOfLines={1}
                >
                  {opt.title}
                </Text>
                <Text style={styles.sheetRowHint} numberOfLines={1}>
                  {MODE_HINTS[opt.key]}
                </Text>
              </View>
              {selected ? (
                <Ionicons
                  name="checkmark"
                  size={iconSize.chevron}
                  color={colors.primaryInk}
                  style={selectSheetStyles.selectedCheck}
                />
              ) : (
                <View style={selectSheetStyles.selectedCheckSpacer} />
              )}
            </AppPressable>
          );
        })}
      </CenteredOverlay>

      <CenteredOverlay
        visible={customOpen}
        onDismiss={() => setCustomOpen(false)}
        bodyStyle={selectSheetStyles.sheet}
        footer={
          <View style={styles.customFooter}>
            <Button
              label="Cancel"
              variant="warning"
              onPress={() => setCustomOpen(false)}
              style={styles.customFooterBtn}
            />
            <Button
              label="Apply"
              variant="success"
              onPress={applyCustom}
              style={styles.customFooterBtn}
            />
          </View>
        }
      >
        <Text style={selectSheetStyles.sheetTitle}>Custom range</Text>
        <Text style={selectSheetStyles.sheetHint}>
          Inclusive dates · at most 360 days · within your books only
        </Text>
        <DateField
          label="Start"
          valueIso={draftStart}
          dateDisplayFormat={dateDisplayFormat}
          minimumDate={minDate}
          maximumDate={maxDate}
          onChangeIso={(iso) => setDraftStart(clampDraftIso(iso))}
        />
        <DateField
          label="End"
          valueIso={draftEnd}
          dateDisplayFormat={dateDisplayFormat}
          minimumDate={minDate}
          maximumDate={maxDate}
          onChangeIso={(iso) => setDraftEnd(clampDraftIso(iso))}
        />
        {customError ? (
          <Text style={styles.customError}>{customError}</Text>
        ) : null}
      </CenteredOverlay>
    </>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    alignSelf: 'stretch',
    marginBottom: space[12],
  },
  fieldShell: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    height: space[52],
    minHeight: space[52],
    maxHeight: space[52],
    borderRadius: radii.md,
    backgroundColor: colors.sheetScrim,
    borderWidth: 1.5,
    borderColor: colors.fieldBorder,
    overflow: 'hidden',
  },
  /** Step hit targets — restored to original 44 width. */
  stepPress: {
    width: space[44],
    height: space[52],
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  /** Owns flex:1 — Pressable must not be the flex child. */
  modeSlot: {
    flex: 1,
    minWidth: 0,
    height: space[52],
  },
  /**
   * Static SelectField-like row. Do not use style={({pressed})=>...} for these
   * layout props on Android — Yoga drops flexDirection and content goes blank.
   * Tight horizontal chrome so the label can use the full centre band.
   */
  modePress: {
    width: '100%',
    height: space[52],
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 0,
  },
  calendarIcon: {
    marginLeft: space[4],
    marginRight: space[6],
    flexShrink: 0,
  },
  periodLabel: {
    flex: 1,
    minWidth: 0,
    ...fieldStyles.valueText,
    includeFontPadding: false,
  },
  chevron: {
    marginLeft: space[2],
    marginRight: space[4],
    flexShrink: 0,
  },
  sheetRowBody: {
    flex: 1,
    minWidth: 0,
    gap: space[2],
  },
  sheetRowHint: {
    ...textStyles.subtext,
  },
  customError: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
    marginBottom: space[8],
  },
  /** Same soft Cancel · Apply row as Analysis custom range — sticky via overlay footer. */
  customFooter: {
    flexDirection: 'row',
    gap: space[10],
    paddingHorizontal: layout.screenHorizontalPadding,
    paddingTop: space[12],
    paddingBottom: space[14],
  },
  customFooterBtn: {
    flex: 1,
  },
});
