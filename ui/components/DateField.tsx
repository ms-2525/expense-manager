import { useEffect, useMemo, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import DateTimePicker, {
  useDefaultStyles,
  type DateType,
} from 'react-native-ui-datepicker';
import { AppPressable } from '@/ui/components/AppPressable';

import {
  DateFormatError,
  formatIsoForDisplay,
  isoToLocalDate,
  localDateToIso,
  parseDisplayDateToIso,
  relativeDayFromToday,
  todayIsoLocal,
  type DateDisplayFormat,
  type RelativeDayFromToday,
} from '@/domain/dates';
import { Button } from '@/ui/components/Button';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { FieldAffordanceWell } from '@/ui/components/FieldAffordanceWell';
import { FieldLabel } from '@/ui/components/FieldLabel';
import { fieldStyles } from '@/ui/components/fieldStyles';
import { PickerSheetTypeField } from '@/ui/components/PickerSheetTypeField';
import { pickerSheetStyles } from '@/ui/components/pickerSheetStyles';
import { type OverlayMotionVariant } from '@/ui/motion';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

/** Day cell hit target — sized for readable day labels + today/selected chrome. */
const DAY_SIZE = 48;

type DateFieldProps = {
  label: string;
  /** Storage ISO YYYY-MM-DD. */
  valueIso: string;
  dateDisplayFormat: DateDisplayFormat;
  hint?: string;
  required?: boolean;
  editable?: boolean;
  /**
   * Calendar icon (+ well accent) color — e.g. moneyFlow income/expense/transfer.
   * Defaults to primary blue on account / neutral forms.
   */
  accentColor?: string;
  /** Soft well behind the calendar icon; defaults to primarySoft. */
  accentSoft?: string;
  minimumDate?: Date;
  maximumDate?: Date;
  /** Outer wrap style (e.g. flex in a date+time row). */
  style?: StyleProp<ViewStyle>;
  /** When true, omit bottom margin (row owns spacing). */
  compact?: boolean;
  /** Overlay enter/exit — default sheet (slide up). */
  motionVariant?: OverlayMotionVariant;
  onChangeIso: (iso: string) => void;
};

/**
 * Date field: closed row matches normal field chrome; tap anywhere opens sheet.
 * Sheet: type box (top) + calendar. Tap a day → commit + close.
 * Buttons: Cancel (yellow/warning), Today (white/light).
 */
export function DateField({
  label,
  valueIso,
  dateDisplayFormat,
  hint,
  required = false,
  editable = true,
  accentColor = colors.primaryBright,
  accentSoft = colors.primarySoft,
  minimumDate,
  maximumDate,
  style,
  compact = false,
  motionVariant = 'sheet',
  onChangeIso,
}: DateFieldProps) {
  const defaultStyles = useDefaultStyles('dark');
  const [open, setOpen] = useState(false);
  /**
   * Calendar highlight while open (not the committed field until a day is tapped
   * or a valid typed date is submitted).
   */
  const [highlightIso, setHighlightIso] = useState(valueIso || todayIsoLocal());
  /** Remount key so open / Today show the correct month for `highlightIso`. */
  const [calendarKey, setCalendarKey] = useState(0);
  /** Sheet-only type box (closed field is display-only). */
  const [sheetText, setSheetText] = useState('');
  const [sheetError, setSheetError] = useState<string | null>(null);

  const displayText = valueIso
    ? formatIsoForDisplay(valueIso, dateDisplayFormat)
    : '';
  const placeholder = formatIsoForDisplay('2026-01-05', dateDisplayFormat);

  const calendarStyles = useMemo(
    () => ({
      ...defaultStyles,
      days: {
        backgroundColor: 'transparent',
      },
      day: {
        width: DAY_SIZE,
        height: DAY_SIZE,
        borderRadius: DAY_SIZE / 2,
        alignItems: 'center' as const,
        justifyContent: 'center' as const,
      },
      day_label: {
        color: colors.textPrimary,
        fontFamily: fonts.medium,
        fontSize: fontSize.xl,
      },
      today: {
        width: DAY_SIZE,
        height: DAY_SIZE,
        borderRadius: DAY_SIZE / 2,
        borderWidth: 2,
        borderColor: accentColor,
        backgroundColor: 'transparent',
        alignItems: 'center' as const,
        justifyContent: 'center' as const,
      },
      today_label: {
        color: accentColor,
        fontFamily: fonts.semibold,
        fontSize: fontSize.xl,
      },
      selected: {
        width: DAY_SIZE,
        height: DAY_SIZE,
        borderRadius: DAY_SIZE / 2,
        backgroundColor: accentColor,
        borderWidth: 2,
        borderColor: accentColor,
        alignItems: 'center' as const,
        justifyContent: 'center' as const,
      },
      selected_label: {
        color: '#ffffff',
        fontFamily: fonts.bold,
        fontSize: fontSize.xl,
      },
      outside_label: {
        color: colors.textMuted,
        fontSize: fontSize.xl,
      },
      weekday_label: {
        color: colors.textMuted,
        fontFamily: fonts.medium,
        fontSize: fontSize.base,
        textTransform: 'uppercase' as const,
      },
      month_selector_label: {
        color: colors.textPrimary,
        fontFamily: fonts.semibold,
        fontSize: fontSize.xl,
      },
      year_selector_label: {
        color: colors.textPrimary,
        fontFamily: fonts.semibold,
        fontSize: fontSize.xl,
      },
      button_prev_image: {
        tintColor: accentColor,
      },
      button_next_image: {
        tintColor: accentColor,
      },
      month: {
        borderColor: colors.strokeStrong,
        borderWidth: 1,
        borderRadius: radii.md,
      },
      month_label: {
        color: colors.textPrimary,
        fontFamily: fonts.medium,
        fontSize: fontSize.lg,
      },
      year: {
        borderColor: colors.strokeStrong,
        borderWidth: 1,
        borderRadius: radii.md,
      },
      year_label: {
        color: colors.textPrimary,
        fontFamily: fonts.medium,
        fontSize: fontSize.lg,
      },
      selected_month: {
        backgroundColor: accentColor,
        borderColor: accentColor,
      },
      selected_month_label: {
        color: '#ffffff',
        fontFamily: fonts.bold,
        fontSize: fontSize.lg,
      },
      selected_year: {
        backgroundColor: accentColor,
        borderColor: accentColor,
      },
      selected_year_label: {
        color: '#ffffff',
        fontFamily: fonts.bold,
        fontSize: fontSize.lg,
      },
      active_year: {
        borderColor: accentColor,
        borderWidth: 1.5,
      },
      active_year_label: {
        color: accentColor,
        fontFamily: fonts.semibold,
        fontSize: fontSize.lg,
      },
    }),
    [defaultStyles, accentColor],
  );

  function commitIso(iso: string) {
    onChangeIso(iso);
  }

  /** Local today, clamped to min/max when set. */
  function todayIsoClamped(): string {
    let today = isoToLocalDate(todayIsoLocal());
    if (minimumDate && today.getTime() < minimumDate.getTime()) {
      today = minimumDate;
    }
    if (maximumDate && today.getTime() > maximumDate.getTime()) {
      today = maximumDate;
    }
    return localDateToIso(today);
  }

  function openPicker() {
    if (!editable) return;
    const startIso = valueIso || todayIsoLocal();
    setHighlightIso(startIso);
    setSheetText(
      valueIso ? formatIsoForDisplay(valueIso, dateDisplayFormat) : '',
    );
    setSheetError(null);
    setCalendarKey((k) => k + 1);
    setOpen(true);
  }

  function cancelPicker() {
    setOpen(false);
    setSheetError(null);
  }

  /**
   * Jump the grid to today's month. Does **not** write the field —
   * user taps a day (including today) to select and close.
   */
  function jumpToToday() {
    const iso = todayIsoClamped();
    setHighlightIso(iso);
    setSheetText(formatIsoForDisplay(iso, dateDisplayFormat));
    setSheetError(null);
    setCalendarKey((k) => k + 1);
  }

  /** Day tap → commit field + close sheet. */
  function onPickerChange({ date }: { date: DateType }) {
    const iso = dateTypeToIso(date);
    if (!iso) return;
    commitIso(iso);
    setOpen(false);
    setSheetError(null);
  }

  function onSheetTextChange(next: string) {
    setSheetText(next);
    setSheetError(null);
    const trimmed = next.trim();
    if (!trimmed) return;
    try {
      const iso = parseDisplayDateToIso(trimmed, dateDisplayFormat);
      setHighlightIso(iso);
    } catch {
      // Incomplete / invalid while typing — keep prior highlight.
    }
  }

  /** Keyboard Done on type box: valid date → commit + close. */
  function commitSheetText() {
    const trimmed = sheetText.trim();
    if (!trimmed) {
      setSheetError('Date is required.');
      return;
    }
    try {
      const iso = parseDisplayDateToIso(trimmed, dateDisplayFormat);
      commitIso(iso);
      setOpen(false);
      setSheetError(null);
    } catch (e) {
      setSheetError(
        e instanceof DateFormatError
          ? e.message
          : `Use ${dateDisplayFormat}.`,
      );
    }
  }

  const highlightDate = useMemo(
    () => isoToLocalDate(highlightIso),
    [highlightIso],
  );

  /**
   * Field title bracket: days from today for the committed value.
   * e.g. DATE (3 days ago) — only the number is bold.
   */
  const titleHint = useMemo(() => {
    if (!valueIso) return hint;
    const relative = relativeDayFromToday(valueIso);
    if (!hint) return <RelativeDayHintInner relative={relative} />;
    return (
      <>
        <RelativeDayHintInner relative={relative} />
        {') • ('}
        {hint}
      </>
    );
  }, [valueIso, hint]);

  return (
    <View
      style={[
        fieldStyles.wrap,
        compact && fieldStyles.wrapDense,
        style,
      ]}
    >
      <FieldLabel
        label={label}
        hint={titleHint}
        hintBullet={titleHint != null && titleHint !== ''}
        required={required}
      />

      {/*
        Shell = fixed 52px View (never put shell chrome on Pressable — Android stretch bug).
        One full-row press layer covers icon + text (A1). Well/text are visual only.
      */}
      <View
        style={[
          fieldStyles.shellAffordance,
          !editable && fieldStyles.shellDisabled,
        ]}
      >
        <FieldAffordanceWell
          icon="calendar-outline"
          side="left"
          accentColor={accentColor}
          accentSoft={accentSoft}
          iconStyle={styles.calendarGlyph}
        />
        <View style={pickerSheetStyles.closedValue} pointerEvents="none">
          <Text
            style={[
              pickerSheetStyles.closedValueText,
              !displayText && pickerSheetStyles.closedValueMuted,
            ]}
            numberOfLines={1}
          >
            {displayText || placeholder}
          </Text>
        </View>
        <AppPressable
          accessibilityRole="button"
          accessibilityLabel={`${label}${displayText ? `, ${displayText}` : ''}`}
          disabled={!editable}
          onPress={openPicker}
          style={({ pressed }) => [
            pickerSheetStyles.closedHit,
            pressed && editable && pickerSheetStyles.closedPressed,
          ]}
        >
          <View style={pickerSheetStyles.closedHitFill} />
        </AppPressable>
      </View>

      <CenteredOverlay
        visible={open}
        onDismiss={cancelPicker}
        bodyStyle={pickerSheetStyles.sheet}
        motionVariant={motionVariant}
      >
        <View style={pickerSheetStyles.toolbar}>
          <Button
            label="Cancel"
            variant="warning"
            onPress={cancelPicker}
            style={pickerSheetStyles.toolbarBtn}
          />
          <Text style={pickerSheetStyles.title} numberOfLines={1}>
            Select date
          </Text>
          <Button
            label="Today"
            variant="light"
            onPress={jumpToToday}
            style={pickerSheetStyles.toolbarBtn}
          />
        </View>

        <PickerSheetTypeField
          value={sheetText}
          onChangeText={onSheetTextChange}
          onSubmitEditing={commitSheetText}
          placeholder={placeholder}
          error={sheetError}
          accessibilityLabel={`${label} text entry`}
        />

        <View style={[pickerSheetStyles.body, styles.calendarWrap]}>
          <DateTimePicker
            key={calendarKey}
            mode="single"
            date={highlightDate}
            onChange={onPickerChange}
            minDate={minimumDate}
            maxDate={maximumDate}
            styles={calendarStyles}
            showOutsideDays
            weekdaysFormat="min"
            navigationPosition="around"
          />
        </View>
      </CenteredOverlay>
    </View>
  );
}

/** Normalize library DateType → storage ISO (local civil date). */
function dateTypeToIso(date: DateType): string | null {
  if (date == null) return null;
  if (date instanceof Date) {
    return localDateToIso(date);
  }
  if (typeof date === 'string') {
    if (/^\d{4}-\d{2}-\d{2}/.test(date)) {
      return date.slice(0, 10);
    }
    const parsed = new Date(date);
    if (!Number.isNaN(parsed.getTime())) return localDateToIso(parsed);
    return null;
  }
  if (typeof date === 'number') {
    const parsed = new Date(date);
    if (!Number.isNaN(parsed.getTime())) return localDateToIso(parsed);
    return null;
  }
  if (
    typeof date === 'object' &&
    'toDate' in date &&
    typeof (date as { toDate: () => Date }).toDate === 'function'
  ) {
    return localDateToIso((date as { toDate: () => Date }).toDate());
  }
  return null;
}

/**
 * Inside FieldLabel brackets — day count is bold; future count is yellow.
 * FieldLabel wraps this in `(…)`.
 */
function RelativeDayHintInner({
  relative,
}: {
  relative: RelativeDayFromToday;
}) {
  if (relative.type === 'today') {
    return <>today</>;
  }

  if (relative.type === 'past') {
    const unit = relative.days === 1 ? 'day' : 'days';
    return (
      <>
        <Text style={styles.relativeDaysBold}>{relative.days}</Text>
        {` ${unit} ago`}
      </>
    );
  }

  const unit = relative.days === 1 ? 'Day' : 'Days';
  return (
    <>
      {'in '}
      <Text style={styles.relativeDaysFuture}>{relative.days}</Text>
      {` ${unit}`}
    </>
  );
}

const styles = StyleSheet.create({
  calendarGlyph: {
    textAlign: 'center',
    marginTop: 1,
  },
  relativeDaysBold: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    color: colors.textSoft,
  },
  relativeDaysFuture: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    color: colors.btnWarningLabel,
  },
  calendarWrap: {
    paddingTop: space[8],
  },
});
