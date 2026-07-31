import { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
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
  relativeDayFromToday,
  todayIsoLocal,
  type DateDisplayFormat,
  type RelativeDayFromToday,
} from '@/domain/dates';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { FieldAffordanceWell } from '@/ui/components/FieldAffordanceWell';
import { FieldLabel } from '@/ui/components/FieldLabel';
import { fieldStyles } from '@/ui/components/fieldStyles';
import { colors, fonts, fontSize, layout, radii, space } from '@/ui/theme/tokens';

/** Day cell hit target — sized for readable day labels + today/selected chrome. */
const DAY_SIZE = 52;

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
  onChangeIso: (iso: string) => void;
};

/**
 * Calendar well + typed entry. Storage stays ISO; display uses profile format.
 * Picker: `react-native-ui-datepicker` in a themed sheet (Android + web).
 *
 * - Tap a day → write field + close (no Done).
 * - Toolbar: Cancel · title · Today (Today only jumps the grid; user taps a day to pick).
 * - Toolbar pill borders live on an **inner View** (Android-safe; Pressable alone often drops borders).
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
  onChangeIso,
}: DateFieldProps) {
  const defaultStyles = useDefaultStyles('dark');
  const [open, setOpen] = useState(false);
  /**
   * Calendar highlight while open (not the committed field until a day is tapped).
   * Today only moves this for navigation; commit happens on day press.
   */
  const [highlightIso, setHighlightIso] = useState(valueIso || todayIsoLocal());
  /**
   * Remount key so open / Today always show the correct month for `highlightIso`.
   */
  const [calendarKey, setCalendarKey] = useState(0);
  const [text, setText] = useState(() =>
    valueIso ? formatIsoForDisplay(valueIso, dateDisplayFormat) : '',
  );
  const [textError, setTextError] = useState<string | null>(null);

  useEffect(() => {
    if (!valueIso) {
      setText('');
      return;
    }
    setText(formatIsoForDisplay(valueIso, dateDisplayFormat));
    setTextError(null);
  }, [valueIso, dateDisplayFormat]);

  const calendarStyles = useMemo(
    () => ({
      ...defaultStyles,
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
        fontSize: fontSize['2xl'],
      },
      today: {
        width: DAY_SIZE,
        height: DAY_SIZE,
        borderRadius: DAY_SIZE / 2,
        borderWidth: 2,
        borderColor: colors.primaryBright,
        backgroundColor: 'transparent',
        alignItems: 'center' as const,
        justifyContent: 'center' as const,
      },
      today_label: {
        color: colors.primaryBright,
        fontFamily: fonts.semibold,
        fontSize: fontSize['2xl'],
      },
      selected: {
        width: DAY_SIZE,
        height: DAY_SIZE,
        borderRadius: DAY_SIZE / 2,
        backgroundColor: colors.primary,
        borderWidth: 2,
        borderColor: colors.primary,
        alignItems: 'center' as const,
        justifyContent: 'center' as const,
      },
      selected_label: {
        color: '#ffffff',
        fontFamily: fonts.bold,
        fontSize: fontSize['2xl'],
      },
      outside_label: {
        color: colors.textMuted,
        fontSize: fontSize['2xl'],
      },
      weekday_label: {
        color: colors.textMuted,
        fontFamily: fonts.medium,
        fontSize: fontSize.lg,
        textTransform: 'uppercase' as const,
      },
      month_selector_label: {
        color: colors.textPrimary,
        fontFamily: fonts.semibold,
        fontSize: fontSize['2xl'],
      },
      year_selector_label: {
        color: colors.textPrimary,
        fontFamily: fonts.semibold,
        fontSize: fontSize['2xl'],
      },
      button_prev_image: {
        tintColor: colors.primaryBright,
      },
      button_next_image: {
        tintColor: colors.primaryBright,
      },
      month: {
        borderColor: colors.strokeStrong,
        borderWidth: 1,
        borderRadius: radii.md,
      },
      month_label: {
        color: colors.textPrimary,
        fontFamily: fonts.medium,
        fontSize: fontSize.xl,
      },
      year: {
        borderColor: colors.strokeStrong,
        borderWidth: 1,
        borderRadius: radii.md,
      },
      year_label: {
        color: colors.textPrimary,
        fontFamily: fonts.medium,
        fontSize: fontSize.xl,
      },
      selected_month: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
      },
      selected_month_label: {
        color: '#ffffff',
        fontFamily: fonts.bold,
        fontSize: fontSize.xl,
      },
      selected_year: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
      },
      selected_year_label: {
        color: '#ffffff',
        fontFamily: fonts.bold,
        fontSize: fontSize.xl,
      },
      active_year: {
        borderColor: colors.primaryBright,
        borderWidth: 1.5,
      },
      active_year_label: {
        color: colors.primaryBright,
        fontFamily: fonts.semibold,
        fontSize: fontSize.xl,
      },
    }),
    [defaultStyles],
  );

  function commitIso(iso: string) {
    onChangeIso(iso);
    setText(formatIsoForDisplay(iso, dateDisplayFormat));
    setTextError(null);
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
    setCalendarKey((k) => k + 1);
    setOpen(true);
  }

  function cancelPicker() {
    setOpen(false);
  }

  /**
   * Jump the grid to today's month. Does **not** write the field —
   * user taps a day (including today) to select and close.
   */
  function jumpToToday() {
    const iso = todayIsoClamped();
    setHighlightIso(iso);
    setCalendarKey((k) => k + 1);
  }

  /** Day tap → commit field + close sheet. */
  function onPickerChange({ date }: { date: DateType }) {
    const iso = dateTypeToIso(date);
    if (!iso) return;
    commitIso(iso);
    setOpen(false);
  }

  function onChangeText(next: string) {
    setText(next);
    setTextError(null);
  }

  function commitText() {
    const trimmed = text.trim();
    if (!trimmed) {
      setTextError('Date is required.');
      return;
    }
    try {
      const iso = parseDisplayDateToIso(trimmed, dateDisplayFormat);
      commitIso(iso);
    } catch (e) {
      setTextError(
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
   * Optional string `hint` stays after a bullet when both are present.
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
          accessibilityLabel="Open date picker"
          disabled={!editable}
          onPress={openPicker}
          iconStyle={styles.calendarGlyph}
        />
        <TextInput
          value={text}
          onChangeText={onChangeText}
          onBlur={commitText}
          onSubmitEditing={commitText}
          editable={editable}
          placeholder={formatIsoForDisplay('2026-01-05', dateDisplayFormat)}
          placeholderTextColor={colors.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
          style={fieldStyles.affordanceInput}
        />
      </View>
      {textError ? <Text style={styles.error}>{textError}</Text> : null}

      <CenteredOverlay
        visible={open}
        onDismiss={cancelPicker}
        bodyStyle={styles.sheet}
      >
        <View style={styles.sheetToolbar}>
          {/* Border on inner View — Android Pressable often drops borderWidth. */}
          <Pressable
            onPress={cancelPicker}
            accessibilityRole="button"
            accessibilityLabel="Cancel"
            style={({ pressed }) => pressed && styles.toolbarPressed}
          >
            <View style={[styles.toolbarPill, styles.toolbarPillCancel]}>
              <Text style={styles.toolbarCancelLabel}>Cancel</Text>
            </View>
          </Pressable>

          <Text style={styles.sheetTitle}>Select date</Text>

          <Pressable
            onPress={jumpToToday}
            accessibilityRole="button"
            accessibilityLabel="Jump to today"
            style={({ pressed }) => pressed && styles.toolbarPressed}
          >
            <View style={[styles.toolbarPill, styles.toolbarPillToday]}>
              <Text style={styles.toolbarTodayLabel}>Today</Text>
            </View>
          </Pressable>
        </View>

        <View style={styles.calendarWrap}>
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
 * e.g. today · 1 day ago · in 7 Days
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

  // Future: number in yellow so it reads as “ahead of today”.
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
  error: {
    marginTop: space[6],
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
  },
  sheet: {
    paddingBottom: space[16],
  },
  sheetToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: layout.screenHorizontalPadding,
    paddingVertical: space[12],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.strokeStrong,
  },
  sheetTitle: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xl,
    color: colors.textSoft,
  },
  /** Day count inside the field-title brackets (rest of hint stays regular). */
  relativeDaysBold: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    color: colors.textSoft,
  },
  /** Future day count — yellow so “ahead of today” is obvious. */
  relativeDaysFuture: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    color: colors.btnWarningLabel,
  },
  /**
   * Pill shell — border/fill on this View (not Pressable) so Android draws the stroke.
   * Same recipe as A→Z / Z→A on manage lists.
   */
  toolbarPill: {
    minWidth: space[72],
    minHeight: space[44],
    paddingVertical: space[8],
    paddingHorizontal: space[14],
    borderRadius: radii.pill,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolbarPillCancel: {
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
  },
  toolbarPillToday: {
    borderColor: colors.primaryBright,
    backgroundColor: colors.primarySoft,
  },
  toolbarCancelLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xl,
    color: colors.textMuted,
  },
  toolbarTodayLabel: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xl,
    color: colors.primaryBright,
  },
  toolbarPressed: {
    opacity: 0.75,
  },
  calendarWrap: {
    paddingHorizontal: layout.screenHorizontalPadding,
    paddingTop: space[8],
  },
});
