import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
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
import { FieldLabel } from '@/ui/components/FieldLabel';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

/** ~10% larger than the previous 22px glyph for clearer tap affordance. */
const CALENDAR_ICON_SIZE = 24;

/** Day cell hit target — keeps today border / selected fill as a clear circle. */
const DAY_SIZE = 36;

type DateFieldProps = {
  label: string;
  /** Storage ISO YYYY-MM-DD. */
  valueIso: string;
  dateDisplayFormat: DateDisplayFormat;
  hint?: string;
  editable?: boolean;
  minimumDate?: Date;
  maximumDate?: Date;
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
  editable = true,
  minimumDate,
  maximumDate,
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
        fontSize: fontSize.md,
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
        fontSize: fontSize.md,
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
        fontSize: fontSize.md,
      },
      outside_label: {
        color: colors.textMuted,
      },
      weekday_label: {
        color: colors.textMuted,
        fontFamily: fonts.medium,
        fontSize: fontSize.sm,
        textTransform: 'uppercase' as const,
      },
      month_selector_label: {
        color: colors.textPrimary,
        fontFamily: fonts.semibold,
        fontSize: fontSize.base,
      },
      year_selector_label: {
        color: colors.textPrimary,
        fontFamily: fonts.semibold,
        fontSize: fontSize.base,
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
      },
      year: {
        borderColor: colors.strokeStrong,
        borderWidth: 1,
        borderRadius: radii.md,
      },
      year_label: {
        color: colors.textPrimary,
        fontFamily: fonts.medium,
      },
      selected_month: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
      },
      selected_month_label: {
        color: '#ffffff',
        fontFamily: fonts.bold,
      },
      selected_year: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
      },
      selected_year_label: {
        color: '#ffffff',
        fontFamily: fonts.bold,
      },
      active_year: {
        borderColor: colors.primaryBright,
        borderWidth: 1.5,
      },
      active_year_label: {
        color: colors.primaryBright,
        fontFamily: fonts.semibold,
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

  return (
    <View style={styles.wrap}>
      <FieldLabel label={label} hint={hint} />

      <View style={[styles.field, !editable && styles.fieldDisabled]}>
        <View style={styles.iconWell}>
          <View style={styles.iconWellAccent} pointerEvents="none" />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open date picker"
            disabled={!editable}
            onPress={openPicker}
            style={({ pressed }) => [
              styles.iconWellHit,
              pressed && editable && styles.iconWellPressed,
            ]}
          >
            <Ionicons
              name="calendar-outline"
              size={CALENDAR_ICON_SIZE}
              color={colors.primaryBright}
              style={styles.calendarGlyph}
            />
          </Pressable>
        </View>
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
          style={styles.input}
        />
      </View>
      {textError ? <Text style={styles.error}>{textError}</Text> : null}

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={cancelPicker}
      >
        <Pressable style={styles.sheetBackdrop} onPress={cancelPicker} />
        <View style={styles.sheet}>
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
        </View>
      </Modal>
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

const styles = StyleSheet.create({
  wrap: {
    marginBottom: space[16],
  },
  field: {
    flexDirection: 'row',
    alignItems: 'stretch',
    height: space[52],
    borderRadius: radii.md,
    backgroundColor: 'rgba(0, 8, 20, 0.45)',
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    overflow: 'hidden',
  },
  fieldDisabled: {
    opacity: 0.55,
  },
  iconWell: {
    width: space[52],
    minWidth: space[52],
    height: '100%',
    alignSelf: 'stretch',
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  iconWellAccent: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 3,
    backgroundColor: colors.primary,
  },
  iconWellHit: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWellPressed: {
    backgroundColor: 'rgba(28, 108, 255, 0.32)',
  },
  calendarGlyph: {
    textAlign: 'center',
    marginTop: 1,
  },
  input: {
    flex: 1,
    minWidth: 0,
    height: '100%',
    paddingHorizontal: space[14],
    fontFamily: fonts.medium,
    fontSize: fontSize.body,
    color: colors.textPrimary,
    textAlignVertical: 'center',
    paddingVertical: 0,
    includeFontPadding: false,
  },
  error: {
    marginTop: space[6],
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.card,
    borderTopRightRadius: radii.card,
    borderTopWidth: 1.5,
    borderColor: colors.strokeStrong,
    paddingBottom: space[24],
  },
  sheetToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space[12],
    paddingVertical: space[12],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.strokeStrong,
  },
  sheetTitle: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.base,
    color: colors.textSoft,
  },
  /**
   * Pill shell — border/fill on this View (not Pressable) so Android draws the stroke.
   * Same recipe as A→Z / Z→A on manage lists.
   */
  toolbarPill: {
    minWidth: space[72],
    minHeight: space[36],
    paddingVertical: space[6],
    paddingHorizontal: space[12],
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
    fontSize: fontSize.base,
    color: colors.textMuted,
  },
  toolbarTodayLabel: {
    fontFamily: fonts.bold,
    fontSize: fontSize.base,
    color: colors.primaryBright,
  },
  toolbarPressed: {
    opacity: 0.75,
  },
  calendarWrap: {
    paddingHorizontal: space[12],
    paddingTop: space[8],
  },
});
