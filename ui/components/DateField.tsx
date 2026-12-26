import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import {
  DateFormatError,
  formatIsoForDisplay,
  isoToLocalDate,
  localDateToIso,
  parseDisplayDateToIso,
  todayIsoLocal,
  type DateDisplayFormat,
} from '@/domain/dates';
import { Button } from '@/ui/components/Button';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { ClosedAffordanceField } from '@/ui/components/ClosedAffordanceField';
import { FieldAffordanceWell } from '@/ui/components/FieldAffordanceWell';
import { FieldLabel } from '@/ui/components/FieldLabel';
import { fieldStyles } from '@/ui/components/fieldStyles';
import { RelativeDayHint } from '@/ui/components/RelativeDayHint';
import { PickerSheetTypeField } from '@/ui/components/PickerSheetTypeField';
import { pickerSheetStyles } from '@/ui/components/pickerSheetStyles';
import { type OverlayMotionVariant } from '@/ui/motion';
import { colors, fonts, fontSize, iconSize, radii, space } from '@/ui/theme/tokens';

/** Type-box seed — no weekday suffix (closed field still shows ` · Mon`). */
function formatIsoForTyping(
  iso: string,
  dateDisplayFormat: DateDisplayFormat,
): string {
  return formatIsoForDisplay(iso, dateDisplayFormat, { withWeekday: false });
}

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
  /**
   * Calendar icon well on the closed field. Hide in narrow half-width
   * rows (filter Start/End) so the date string is not truncated.
   */
  showIcon?: boolean;
  /**
   * Closed-value font size. Default is `fontSize.input`.
   * Exception for filter half-width Start/End (pass 14) — not the global field size.
   */
  valueFontSize?: number;
  /** Overlay enter/exit — default sheet (slide up). */
  motionVariant?: OverlayMotionVariant;
  /**
   * Bump to open the sheet from outside (e.g. hero cell).
   * Ignored while not editable.
   */
  openRequestId?: number;
  /**
   * Backdrop / Cancel without picking a day (not called after Today / a day tap).
   * Used by guided add-entry to stop the auto-open chain.
   */
  onDismissWithoutSelection?: () => void;
  /**
   * Sheet only — no closed field chrome (hero / external trigger).
   */
  hideClosedField?: boolean;
  onChangeIso: (iso: string) => void;
};

/**
 * Date field: closed row matches normal field chrome; tap anywhere opens sheet.
 * Sheet: type box (top) + calendar. Tap a day → commit + close.
 * Buttons: Cancel (yellow/warning), Today (white/light) — Today selects + closes.
 */
export function DateField({
  label,
  valueIso,
  dateDisplayFormat,
  hint,
  required = false,
  editable = true,
  accentColor = colors.primaryInk,
  accentSoft = colors.primarySoft,
  minimumDate,
  maximumDate,
  style,
  compact = false,
  showIcon = true,
  valueFontSize,
  motionVariant = 'sheet',
  openRequestId,
  onDismissWithoutSelection,
  hideClosedField = false,
  onChangeIso,
}: DateFieldProps) {
  const defaultStyles = useDefaultStyles('dark');
  // The library returns a fresh object each render; capture the first one so
  // calendarStyles stays stable across parent re-renders.
  const baseCalendarStylesRef = useRef(defaultStyles);
  const [open, setOpen] = useState(false);
  /**
   * Calendar highlight while open (not the committed field until a day is tapped
   * or a valid typed date is submitted).
   */
  const [highlightIso, setHighlightIso] = useState(valueIso || todayIsoLocal());
  /** Remount key so open shows the correct month for `highlightIso`. */
  const [calendarKey, setCalendarKey] = useState(0);
  /** Seed for sheet type box (owned locally there — avoids calendar re-render per keystroke). */
  const [sheetSeedText, setSheetSeedText] = useState('');

  const displayText = valueIso
    ? formatIsoForDisplay(valueIso, dateDisplayFormat)
    : '';
  const placeholder = formatIsoForTyping('2026-01-05', dateDisplayFormat);

  const calendarStyles = useMemo(
    () => ({
      ...baseCalendarStylesRef.current,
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
        color: colors.onPrimaryLabel,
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
      button_prev: styles.monthNavBtn,
      button_next: styles.monthNavBtn,
      button_prev_image: {
        tintColor: accentColor,
        width: iconSize.header,
        height: iconSize.header,
      },
      button_next_image: {
        tintColor: accentColor,
        width: iconSize.header,
        height: iconSize.header,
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
        color: colors.onPrimaryLabel,
        fontFamily: fonts.bold,
        fontSize: fontSize.lg,
      },
      selected_year: {
        backgroundColor: accentColor,
        borderColor: accentColor,
      },
      selected_year_label: {
        color: colors.onPrimaryLabel,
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
    [accentColor],
  );

  const onChangeIsoRef = useRef(onChangeIso);
  onChangeIsoRef.current = onChangeIso;

  const commitIso = useCallback((iso: string) => {
    onChangeIsoRef.current(iso);
  }, []);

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

  const openPicker = useCallback(() => {
    if (!editable) return;
    const startIso = valueIso || todayIsoLocal();
    setHighlightIso(startIso);
    setSheetSeedText(
      valueIso ? formatIsoForTyping(valueIso, dateDisplayFormat) : '',
    );
    setCalendarKey((k) => k + 1);
    setOpen(true);
  }, [editable, valueIso, dateDisplayFormat]);

  const prevOpenRequestId = useRef(openRequestId);
  useEffect(() => {
    if (openRequestId == null || openRequestId < 1) return;
    if (prevOpenRequestId.current === openRequestId) return;
    prevOpenRequestId.current = openRequestId;
    openPicker();
  }, [openRequestId, openPicker]);

  function cancelPicker() {
    setOpen(false);
    onDismissWithoutSelection?.();
  }

  /** Select today (clamped to min/max) and close — same idea as time’s Now. */
  function selectToday() {
    const iso = todayIsoClamped();
    commitIso(iso);
    setOpen(false);
  }

  /**
   * Stable handler — react-native-ui-datepicker re-syncs whenever `onChange`
   * identity changes; an inline function caused a calendar reset (and cursor
   * jump in the type box) on every keystroke.
   */
  const onPickerChange = useCallback(
    ({ date }: { date: DateType }) => {
      const iso = dateTypeToIso(date);
      if (!iso) return;
      commitIso(iso);
      setOpen(false);
    },
    [commitIso],
  );

  const onTypedHighlight = useCallback((iso: string) => {
    setHighlightIso(iso);
  }, []);

  const onTypedCommit = useCallback(
    (iso: string) => {
      commitIso(iso);
      setOpen(false);
    },
    [commitIso],
  );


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
    if (!hint) return <RelativeDayHint iso={valueIso} />;
    return (
      <>
        <RelativeDayHint iso={valueIso} />
        {') • ('}
        {hint}
      </>
    );
  }, [valueIso, hint]);

  return (
    <View
      style={[
        !hideClosedField && fieldStyles.wrap,
        !hideClosedField && compact && fieldStyles.wrapDense,
        style,
      ]}
    >
      {!hideClosedField ? (
        <>
          <FieldLabel
            label={label}
            hint={titleHint}
            hintBullet={titleHint != null && titleHint !== ''}
            hintColor={valueIso && !hint ? colors.accentPurple : undefined}
            required={required}
          />

          <ClosedAffordanceField
            accessibilityLabel={`${label}${displayText ? `, ${displayText}` : ''}`}
            disabled={!editable}
            onPress={openPicker}
          >
            {showIcon ? (
              <FieldAffordanceWell
                icon="calendar-outline"
                side="left"
                accentColor={accentColor}
                accentSoft={accentSoft}
                iconStyle={styles.calendarGlyph}
              />
            ) : null}
            <View style={pickerSheetStyles.closedValue}>
              <Text
                style={[
                  pickerSheetStyles.closedValueText,
                  valueFontSize != null && { fontSize: valueFontSize },
                  !displayText && pickerSheetStyles.closedValueMuted,
                ]}
                numberOfLines={1}
              >
                {displayText || placeholder}
              </Text>
            </View>
          </ClosedAffordanceField>
        </>
      ) : null}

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
            onPress={selectToday}
            accessibilityLabel="Select today"
            style={pickerSheetStyles.toolbarBtn}
          />
        </View>

        <DateSheetTypeBox
          key={calendarKey}
          seedText={sheetSeedText}
          placeholder={placeholder}
          dateDisplayFormat={dateDisplayFormat}
          accessibilityLabel={`${label} text entry`}
          onHighlightIso={onTypedHighlight}
          onCommitIso={onTypedCommit}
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

/**
 * Owns type-box text locally so keystrokes do not re-render the calendar
 * (and do not churn DateTimePicker’s `onChange` effect).
 */
function DateSheetTypeBox({
  seedText,
  placeholder,
  dateDisplayFormat,
  accessibilityLabel,
  onHighlightIso,
  onCommitIso,
}: {
  seedText: string;
  placeholder: string;
  dateDisplayFormat: DateDisplayFormat;
  accessibilityLabel: string;
  onHighlightIso: (iso: string) => void;
  onCommitIso: (iso: string) => void;
}) {
  const [text, setText] = useState(seedText);
  const [error, setError] = useState<string | null>(null);

  function onChangeText(next: string) {
    setText(next);
    setError(null);
    const trimmed = next.trim();
    if (!trimmed) return;
    try {
      onHighlightIso(parseDisplayDateToIso(trimmed, dateDisplayFormat));
    } catch {
      // Incomplete / invalid while typing — keep prior highlight.
    }
  }

  function commitSheetText() {
    const trimmed = text.trim();
    if (!trimmed) {
      setError('Date is required.');
      return;
    }
    try {
      onCommitIso(parseDisplayDateToIso(trimmed, dateDisplayFormat));
      setError(null);
    } catch (e) {
      setError(
        e instanceof DateFormatError
          ? e.message
          : `Use ${dateDisplayFormat}.`,
      );
    }
  }

  return (
    <PickerSheetTypeField
      value={text}
      onChangeText={onChangeText}
      onSubmitEditing={commitSheetText}
      placeholder={placeholder}
      error={error}
      accessibilityLabel={accessibilityLabel}
    />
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

const styles = StyleSheet.create({
  calendarGlyph: {
    textAlign: 'center',
    marginTop: 1,
  },
  calendarWrap: {
    paddingTop: space[8],
  },
  /**
   * Month ‹ › — HeaderIconButton circle ring at calendar well size 36.
   * Applied on the library inner View (not Pressable) so Android paints the
   * border. padding: 0 overrides the library’s 4px pad so the ring stays round.
   */
  monthNavBtn: {
    width: space[36],
    height: space[36],
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.textMuted,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 0,
  },
});
