/**
 * Optional transaction time — text entry + clock well on the **right**.
 * Storage: HH:mm (24h) or null. Companion to DateField (calendar well left).
 *
 * Picker: column wheels only (no extra native library / analog face).
 * 24h → Hour 00–23 · Min; 12h → Hour 1–12 · Min · AM/PM.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import {
  DateFormatError,
  DEFAULT_TIME_DISPLAY_FORMAT,
  formatHmForDisplay,
  hmToParts,
  hour12To24,
  hour24To12,
  nowLocalTimeHm,
  parseTimeToHm,
  partsToHm,
  timeInputPlaceholder,
  type TimeDisplayFormat,
} from '@/domain/dates';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { FieldAffordanceWell } from '@/ui/components/FieldAffordanceWell';
import { FieldLabel } from '@/ui/components/FieldLabel';
import { fieldStyles } from '@/ui/components/fieldStyles';
import { colors, fonts, fontSize, layout, radii, space } from '@/ui/theme/tokens';

const HOURS_24 = Array.from({ length: 24 }, (_, i) => i);
const HOURS_12 = Array.from({ length: 12 }, (_, i) => i + 1);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);
/** AM = 0, PM = 1 — numeric so WheelColumn stays number[]. */
const PERIOD_CODES = [0, 1] as const;
const PICKER_ROW = 40;

type TimeFieldProps = {
  label?: string;
  /** Storage HH:mm or null / empty. */
  valueHm: string | null;
  /** 12h / 24h display preference (storage stays HH:mm). */
  timeDisplayFormat?: TimeDisplayFormat;
  hint?: string;
  required?: boolean;
  editable?: boolean;
  accentColor?: string;
  accentSoft?: string;
  /** Outer wrap style (e.g. flex:1 in a date+time row). */
  style?: StyleProp<ViewStyle>;
  /** When true, omit bottom margin (row owns spacing). */
  compact?: boolean;
  onChangeHm: (hm: string | null) => void;
};

/**
 * Time text + right clock well. Picker: hour · minute [· AM/PM] + Now / Clear / Done.
 */
export function TimeField({
  label = 'Time',
  valueHm,
  timeDisplayFormat = DEFAULT_TIME_DISPLAY_FORMAT,
  hint,
  required = false,
  editable = true,
  accentColor = colors.primaryBright,
  accentSoft = colors.primarySoft,
  style,
  compact = false,
  onChangeHm,
}: TimeFieldProps) {
  const is12h = timeDisplayFormat === '12h';
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(() =>
    formatHmForDisplay(valueHm, timeDisplayFormat),
  );
  const [textError, setTextError] = useState<string | null>(null);
  /** Internal pick state always 24h hour 0–23. */
  const [pickHour, setPickHour] = useState(12);
  const [pickMinute, setPickMinute] = useState(0);

  useEffect(() => {
    setText(formatHmForDisplay(valueHm, timeDisplayFormat));
    setTextError(null);
  }, [valueHm, timeDisplayFormat]);

  function commitText() {
    const trimmed = text.trim();
    if (!trimmed) {
      onChangeHm(null);
      setText('');
      setTextError(null);
      return;
    }
    try {
      const hm = parseTimeToHm(trimmed);
      onChangeHm(hm);
      setText(formatHmForDisplay(hm, timeDisplayFormat));
      setTextError(null);
    } catch (e) {
      setTextError(
        e instanceof DateFormatError
          ? e.message
          : is12h
            ? 'Use h:mm AM/PM (e.g. 2:30 PM).'
            : 'Use HH:mm (24-hour).',
      );
    }
  }

  function openPicker() {
    if (!editable) return;
    try {
      const base = valueHm ? hmToParts(valueHm) : hmToParts(nowLocalTimeHm());
      setPickHour(base.hour);
      setPickMinute(base.minute);
    } catch {
      const now = hmToParts(nowLocalTimeHm());
      setPickHour(now.hour);
      setPickMinute(now.minute);
    }
    setOpen(true);
  }

  function applyPicked() {
    const hm = partsToHm(pickHour, pickMinute);
    onChangeHm(hm);
    setText(formatHmForDisplay(hm, timeDisplayFormat));
    setTextError(null);
    setOpen(false);
  }

  function clearTime() {
    onChangeHm(null);
    setText('');
    setTextError(null);
    setOpen(false);
  }

  function setNow() {
    const hm = nowLocalTimeHm();
    onChangeHm(hm);
    setText(formatHmForDisplay(hm, timeDisplayFormat));
    setTextError(null);
    setOpen(false);
  }

  const hour24Data = useMemo(() => HOURS_24, []);
  const hour12Data = useMemo(() => HOURS_12, []);
  const minuteData = useMemo(() => MINUTES, []);
  const periodData = useMemo(() => [...PERIOD_CODES], []);

  const { hour12: pickHour12, period: pickPeriod } = hour24To12(pickHour);

  function setHour12(next12: number) {
    setPickHour(hour12To24(next12, pickPeriod));
  }

  function setPeriod(next: 'AM' | 'PM') {
    setPickHour(hour12To24(pickHour12, next));
  }

  return (
    <View
      style={[
        fieldStyles.wrap,
        compact && fieldStyles.wrapDense,
        style,
      ]}
    >
      <FieldLabel label={label} hint={hint} required={required} />

      <View
        style={[
          fieldStyles.shellAffordance,
          !editable && fieldStyles.shellDisabled,
        ]}
      >
        <TextInput
          value={text}
          onChangeText={(next) => {
            setText(next);
            setTextError(null);
          }}
          onBlur={commitText}
          onSubmitEditing={commitText}
          editable={editable}
          placeholder={timeInputPlaceholder(timeDisplayFormat)}
          placeholderTextColor={colors.textMuted}
          autoCapitalize="characters"
          autoCorrect={false}
          keyboardType="numbers-and-punctuation"
          style={fieldStyles.affordanceInput}
          accessibilityLabel={label}
        />
        <FieldAffordanceWell
          icon="time-outline"
          side="right"
          accentColor={accentColor}
          accentSoft={accentSoft}
          accessibilityLabel="Open time picker"
          disabled={!editable}
          onPress={openPicker}
        />
      </View>
      {textError ? <Text style={styles.error}>{textError}</Text> : null}

      <CenteredOverlay
        visible={open}
        onDismiss={() => setOpen(false)}
        bodyStyle={styles.sheet}
      >
        <View style={styles.sheetToolbar}>
          <Pressable
            onPress={() => setOpen(false)}
            accessibilityRole="button"
            accessibilityLabel="Cancel"
            style={({ pressed }) => pressed && styles.toolbarPressed}
          >
            <View style={[styles.toolbarPill, styles.toolbarPillCancel]}>
              <Text style={styles.toolbarCancelLabel}>Cancel</Text>
            </View>
          </Pressable>

          <Text style={styles.sheetTitle}>Select time</Text>

          <Pressable
            onPress={setNow}
            accessibilityRole="button"
            accessibilityLabel="Use current time"
            style={({ pressed }) => pressed && styles.toolbarPressed}
          >
            <View style={[styles.toolbarPill, styles.toolbarPillAccent]}>
              <Text style={[styles.toolbarAccentLabel, { color: accentColor }]}>
                Now
              </Text>
            </View>
          </Pressable>
        </View>

        <View style={styles.pickerRow}>
          {is12h ? (
            <WheelColumn
              data={hour12Data}
              selected={pickHour12}
              onSelect={setHour12}
              format={(n) => String(n)}
              label="Hour"
              narrow
            />
          ) : (
            <WheelColumn
              data={hour24Data}
              selected={pickHour}
              onSelect={setPickHour}
              format={(n) => n.toString().padStart(2, '0')}
              label="Hour"
            />
          )}
          <Text style={styles.colon}>:</Text>
          <WheelColumn
            data={minuteData}
            selected={pickMinute}
            onSelect={setPickMinute}
            format={(n) => n.toString().padStart(2, '0')}
            label="Min"
            narrow={is12h}
          />
          {is12h ? (
            <WheelColumn
              data={periodData}
              selected={pickPeriod === 'AM' ? 0 : 1}
              onSelect={(n) => setPeriod(n === 0 ? 'AM' : 'PM')}
              format={(n) => (n === 0 ? 'AM' : 'PM')}
              label=" "
              narrow
            />
          ) : null}
        </View>

        <View style={styles.sheetFooter}>
          <Pressable
            onPress={clearTime}
            accessibilityRole="button"
            accessibilityLabel="Clear time"
            style={({ pressed }) => pressed && styles.toolbarPressed}
          >
            <View style={[styles.toolbarPill, styles.toolbarPillCancel]}>
              <Text style={styles.toolbarCancelLabel}>Clear</Text>
            </View>
          </Pressable>
          <Pressable
            onPress={applyPicked}
            accessibilityRole="button"
            accessibilityLabel="Done"
            style={({ pressed }) => pressed && styles.toolbarPressed}
          >
            <View
              style={[
                styles.toolbarPill,
                styles.toolbarPillAccent,
                { borderColor: accentColor, backgroundColor: accentSoft },
              ]}
            >
              <Text style={[styles.toolbarAccentLabel, { color: accentColor }]}>
                Done
              </Text>
            </View>
          </Pressable>
        </View>
      </CenteredOverlay>
    </View>
  );
}

function WheelColumn({
  data,
  selected,
  onSelect,
  format,
  label,
  narrow = false,
}: {
  data: number[];
  selected: number;
  onSelect: (n: number) => void;
  format: (n: number) => string;
  label: string;
  narrow?: boolean;
}) {
  // ScrollView (not FlatList) — picker sits inside CenteredOverlay’s ScrollView;
  // VirtualizedList nesting would warn and break windowing.
  const scrollRef = useRef<ScrollView>(null);
  const selectedIndex = Math.max(0, data.indexOf(selected));

  useEffect(() => {
    const y = Math.max(0, selectedIndex * PICKER_ROW);
    // Defer until layout; fire-and-forget is fine for open animation.
    requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({ y, animated: false });
    });
  }, [selectedIndex]);

  return (
    <View style={[styles.wheelCol, narrow && styles.wheelColNarrow]}>
      <Text style={styles.wheelLabel}>{label}</Text>
      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
        style={styles.wheelList}
        contentContainerStyle={styles.wheelListContent}
        keyboardShouldPersistTaps="handled"
      >
        {data.map((item) => {
          const on = item === selected;
          return (
            <Pressable
              key={String(item)}
              onPress={() => onSelect(item)}
              style={[styles.wheelItem, on && styles.wheelItemOn]}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
            >
              <Text style={[styles.wheelItemText, on && styles.wheelItemTextOn]}>
                {format(item)}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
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
    fontSize: fontSize.base,
    color: colors.textSoft,
  },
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
  toolbarPillAccent: {
    borderColor: colors.primaryBright,
    backgroundColor: colors.primarySoft,
  },
  toolbarCancelLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.base,
    color: colors.textMuted,
  },
  toolbarAccentLabel: {
    fontFamily: fonts.bold,
    fontSize: fontSize.base,
  },
  toolbarPressed: {
    opacity: 0.75,
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: layout.screenHorizontalPadding,
    paddingTop: space[12],
    gap: space[6],
  },
  colon: {
    fontFamily: fonts.bold,
    fontSize: fontSize['2xl'],
    color: colors.textSoft,
    marginTop: space[20],
  },
  wheelCol: {
    flex: 1,
    maxWidth: 120,
    alignItems: 'center',
  },
  wheelColNarrow: {
    maxWidth: 88,
  },
  wheelLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    marginBottom: space[6],
    minHeight: 16,
  },
  wheelList: {
    height: PICKER_ROW * 5,
    width: '100%',
  },
  wheelListContent: {
    paddingVertical: PICKER_ROW * 2,
  },
  wheelItem: {
    height: PICKER_ROW,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.sm,
  },
  wheelItemOn: {
    backgroundColor: colors.primarySoft,
  },
  wheelItemText: {
    fontFamily: fonts.medium,
    fontSize: fontSize.lg,
    color: colors.textMuted,
  },
  wheelItemTextOn: {
    fontFamily: fonts.bold,
    color: colors.textPrimary,
  },
  sheetFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: layout.screenHorizontalPadding,
    paddingTop: space[16],
    gap: space[12],
  },
});
