import { Ionicons } from '@expo/vector-icons';
import DateTimePicker, {
  type DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import { useEffect, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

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
 * Emoji-style control: calendar icon opens picker; text field for manual entry.
 * Storage remains ISO; display uses profile format.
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
  const [open, setOpen] = useState(false);
  const [iosDraft, setIosDraft] = useState<Date | null>(null);
  const [text, setText] = useState(() =>
    valueIso
      ? formatIsoForDisplay(valueIso, dateDisplayFormat, { withWeekday: false })
      : '',
  );
  const [textError, setTextError] = useState<string | null>(null);

  useEffect(() => {
    if (!valueIso) {
      setText('');
      return;
    }
    setText(
      formatIsoForDisplay(valueIso, dateDisplayFormat, { withWeekday: false }),
    );
    setTextError(null);
  }, [valueIso, dateDisplayFormat]);

  const weekdayHint = (() => {
    try {
      if (!valueIso) return null;
      return formatIsoForDisplay(valueIso, dateDisplayFormat, {
        withWeekday: true,
      });
    } catch {
      return null;
    }
  })();

  const pickerValue = isoToLocalDate(valueIso || todayIsoLocal());

  function openPicker() {
    if (!editable) return;
    setIosDraft(pickerValue);
    setOpen(true);
  }

  function commitIso(iso: string) {
    onChangeIso(iso);
    setText(
      formatIsoForDisplay(iso, dateDisplayFormat, { withWeekday: false }),
    );
    setTextError(null);
  }

  function commitFromPicker(date: Date) {
    commitIso(localDateToIso(date));
  }

  function onAndroidChange(event: DateTimePickerEvent, date?: Date) {
    setOpen(false);
    if (event.type === 'dismissed' || !date) return;
    commitFromPicker(date);
  }

  function onIosChange(_event: DateTimePickerEvent, date?: Date) {
    if (date) setIosDraft(date);
  }

  function confirmIos() {
    if (iosDraft) commitFromPicker(iosDraft);
    setOpen(false);
    setIosDraft(null);
  }

  function cancelIos() {
    setOpen(false);
    setIosDraft(null);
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

  return (
    <View style={styles.wrap}>
      <FieldLabel label={label} hint={hint} />

      {/* Same shell as Icon field: tinted well (left) + text; blue accent on well right. */}
      <View style={[styles.field, !editable && styles.fieldDisabled]}>
        <View style={styles.iconWell}>
          {/* Accent drawn absolute so it does not shrink the centering box */}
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
          placeholder={formatIsoForDisplay(
            '2026-01-05',
            dateDisplayFormat,
            { withWeekday: false },
          )}
          placeholderTextColor={colors.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
          style={styles.input}
        />
      </View>
      {weekdayHint && !textError ? (
        <Text style={styles.weekday}>{weekdayHint}</Text>
      ) : null}
      {textError ? <Text style={styles.error}>{textError}</Text> : null}

      {Platform.OS === 'android' && open ? (
        <DateTimePicker
          value={pickerValue}
          mode="date"
          display="default"
          onChange={onAndroidChange}
          minimumDate={minimumDate}
          maximumDate={maximumDate}
        />
      ) : null}

      {Platform.OS === 'ios' || Platform.OS === 'web' ? (
        <Modal
          visible={open}
          transparent
          animationType={Platform.OS === 'ios' ? 'slide' : 'fade'}
          onRequestClose={cancelIos}
        >
          <Pressable style={styles.iosBackdrop} onPress={cancelIos} />
          <View style={styles.iosSheet}>
            <View style={styles.iosToolbar}>
              <Pressable
                onPress={cancelIos}
                style={[styles.iosAction, styles.iosActionBorder]}
                accessibilityRole="button"
              >
                <Text style={styles.iosCancel}>Cancel</Text>
              </Pressable>
              <Text style={styles.iosTitle}>{label}</Text>
              <Pressable
                onPress={confirmIos}
                style={[
                  styles.iosAction,
                  styles.iosActionBorder,
                  styles.iosDoneBtn,
                ]}
                accessibilityRole="button"
              >
                <Text style={styles.iosDone}>Done</Text>
              </Pressable>
            </View>
            <DateTimePicker
              value={iosDraft ?? pickerValue}
              mode="date"
              display="spinner"
              onChange={onIosChange}
              minimumDate={minimumDate}
              maximumDate={maximumDate}
              themeVariant="dark"
              style={styles.iosPicker}
            />
          </View>
        </Modal>
      ) : null}
    </View>
  );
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
  /**
   * Matches Icon emoji well: soft blue tint + primary accent on the RIGHT edge.
   * Accent is absolute so the icon centers in the full 52×52 well (not skewed by border).
   */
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
  /** Ionicons calendar can sit optically high; nudge into true visual center. */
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
  weekday: {
    marginTop: space[6],
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.primaryBright,
  },
  error: {
    marginTop: space[6],
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
  },
  iosBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  iosSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.card,
    borderTopRightRadius: radii.card,
    borderTopWidth: 1.5,
    borderColor: colors.strokeStrong,
    paddingBottom: space[24],
  },
  iosToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space[12],
    paddingVertical: space[12],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.strokeStrong,
  },
  iosTitle: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.base,
    color: colors.textSoft,
  },
  iosAction: {
    paddingVertical: space[6],
    paddingHorizontal: space[12],
    borderRadius: radii.pill,
    minWidth: space[72],
    alignItems: 'center',
  },
  iosActionBorder: {
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
  },
  iosDoneBtn: {
    borderColor: colors.primaryBright,
    backgroundColor: colors.primarySoft,
  },
  iosCancel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.base,
    color: colors.textMuted,
  },
  iosDone: {
    fontFamily: fonts.bold,
    fontSize: fontSize.base,
    color: colors.primaryBright,
  },
  iosPicker: {
    alignSelf: 'center',
  },
});
