/**
 * Optional transaction time — closed field is display-only; tap opens sheet.
 * Storage: HH:mm (24h) or null. Companion to DateField (calendar well left).
 *
 * Picker: type box + fling wheels (hours/minutes loop; AM/PM does not).
 * 24h → Hour 00–23 · Min; 12h → Hour 1–12 · Min · AM/PM.
 * Buttons: Cancel (yellow), Now (secondary), Clear (red), Done (green).
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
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
import { Button } from '@/ui/components/Button';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { ClosedAffordanceField } from '@/ui/components/ClosedAffordanceField';
import { FieldAffordanceWell } from '@/ui/components/FieldAffordanceWell';
import { FieldLabel } from '@/ui/components/FieldLabel';
import { fieldStyles } from '@/ui/components/fieldStyles';
import { PickerSheetTypeField } from '@/ui/components/PickerSheetTypeField';
import { pickerSheetStyles } from '@/ui/components/pickerSheetStyles';
import { TimeWheelColumn } from '@/ui/components/TimeWheelColumn';
import { type OverlayMotionVariant } from '@/ui/motion';
import { colors } from '@/ui/theme/tokens';

const HOURS_24 = Array.from({ length: 24 }, (_, i) => i);
const HOURS_12 = Array.from({ length: 12 }, (_, i) => i + 1);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);
/** AM = 0, PM = 1 — numeric so TimeWheelColumn stays number[]. */
const PERIOD_CODES = [0, 1] as const;

const formatHour12 = (n: number) => String(n);
const formatHour24 = (n: number) => n.toString().padStart(2, '0');
const formatMinute = (n: number) => n.toString().padStart(2, '0');
const formatPeriod = (n: number) => (n === 0 ? 'AM' : 'PM');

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
  /** Overlay enter/exit — default sheet (slide up). */
  motionVariant?: OverlayMotionVariant;
  /**
   * Bump to open the sheet from outside (e.g. hero cell).
   * Ignored while not editable.
   */
  openRequestId?: number;
  /**
   * Backdrop / Cancel without Done / Now / Clear (not called after a commit).
   * Used by guided add-entry to stop the auto-open chain.
   */
  onDismissWithoutSelection?: () => void;
  /**
   * Sheet only — no closed field chrome (hero / external trigger).
   */
  hideClosedField?: boolean;
  onChangeHm: (hm: string | null) => void;
};

/**
 * Time field: normal field chrome; one full-row press opens sheet.
 * Type at top of sheet or scroll center-snap wheels; Done commits.
 */
export function TimeField({
  label = 'Time',
  valueHm,
  timeDisplayFormat = DEFAULT_TIME_DISPLAY_FORMAT,
  hint,
  required = false,
  editable = true,
  accentColor = colors.primaryInk,
  accentSoft = colors.primarySoft,
  style,
  compact = false,
  motionVariant = 'sheet',
  openRequestId,
  onDismissWithoutSelection,
  hideClosedField = false,
  onChangeHm,
}: TimeFieldProps) {
  const is12h = timeDisplayFormat === '12h';
  const [open, setOpen] = useState(false);
  /** Seed + remount key for the isolated sheet type box. */
  const [sheetSeedText, setSheetSeedText] = useState('');
  const [sheetKey, setSheetKey] = useState(0);
  /** Bumps only when wheels change so typing is never overwritten. */
  const [wheelSyncVersion, setWheelSyncVersion] = useState(0);
  /** Internal pick state always 24h hour 0–23. */
  const [pickHour, setPickHour] = useState(12);
  const [pickMinute, setPickMinute] = useState(0);

  const displayText = formatHmForDisplay(valueHm, timeDisplayFormat);
  const placeholder = timeInputPlaceholder(timeDisplayFormat);

  function syncWheelsFromHm(hm: string) {
    try {
      const parts = hmToParts(hm);
      setPickHour(parts.hour);
      setPickMinute(parts.minute);
    } catch {
      const now = hmToParts(nowLocalTimeHm());
      setPickHour(now.hour);
      setPickMinute(now.minute);
    }
  }

  const openPicker = useCallback(() => {
    if (!editable) return;
    if (valueHm) {
      syncWheelsFromHm(valueHm);
      setSheetSeedText(formatHmForDisplay(valueHm, timeDisplayFormat));
    } else {
      const now = hmToParts(nowLocalTimeHm());
      setPickHour(now.hour);
      setPickMinute(now.minute);
      setSheetSeedText(
        formatHmForDisplay(partsToHm(now.hour, now.minute), timeDisplayFormat),
      );
    }
    setSheetKey((k) => k + 1);
    setOpen(true);
  }, [editable, valueHm, timeDisplayFormat]);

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

  function applyPicked() {
    const hm = partsToHm(pickHour, pickMinute);
    onChangeHm(hm);
    setOpen(false);
  }

  function clearTime() {
    onChangeHm(null);
    setOpen(false);
  }

  function setNow() {
    const hm = nowLocalTimeHm();
    onChangeHm(hm);
    setOpen(false);
  }

  const onTypedHighlight = useCallback((hm: string) => {
    const parts = hmToParts(hm);
    setPickHour(parts.hour);
    setPickMinute(parts.minute);
  }, []);

  const onTypedCommit = useCallback(
    (hm: string | null) => {
      onChangeHm(hm);
      setOpen(false);
    },
    [onChangeHm],
  );

  /** Keep type box in sync when wheels change (never while typing). */
  const selectHour = useCallback((h: number) => {
    setPickHour(h);
    setWheelSyncVersion((v) => v + 1);
  }, []);

  const selectMinute = useCallback((m: number) => {
    setPickMinute(m);
    setWheelSyncVersion((v) => v + 1);
  }, []);

  const { hour12: pickHour12, period: pickPeriod } = hour24To12(pickHour);

  const selectHour12 = useCallback(
    (next12: number) => {
      selectHour(hour12To24(next12, pickPeriod));
    },
    [pickPeriod, selectHour],
  );

  const selectPeriod = useCallback(
    (next: 'AM' | 'PM') => {
      selectHour(hour12To24(pickHour12, next));
    },
    [pickHour12, selectHour],
  );

  const selectPeriodCode = useCallback(
    (n: number) => {
      selectPeriod(n === 0 ? 'AM' : 'PM');
    },
    [selectPeriod],
  );

  const hour24Data = useMemo(() => HOURS_24, []);
  const hour12Data = useMemo(() => HOURS_12, []);
  const minuteData = useMemo(() => MINUTES, []);
  const periodData = useMemo(() => [...PERIOD_CODES], []);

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
          <FieldLabel label={label} hint={hint} required={required} />

          <ClosedAffordanceField
            accessibilityLabel={`${label}${displayText ? `, ${displayText}` : ''}`}
            disabled={!editable}
            onPress={openPicker}
          >
            <View style={pickerSheetStyles.closedValue}>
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
            <FieldAffordanceWell
              icon="time-outline"
              side="right"
              accentColor={accentColor}
              accentSoft={accentSoft}
            />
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
            Select time
          </Text>
          <Button
            label="Now"
            variant="secondary"
            onPress={setNow}
            style={pickerSheetStyles.toolbarBtn}
          />
        </View>

        <TimeSheetTypeBox
          key={sheetKey}
          seedText={sheetSeedText}
          pickedText={formatHmForDisplay(
            partsToHm(pickHour, pickMinute),
            timeDisplayFormat,
          )}
          wheelSyncVersion={wheelSyncVersion}
          placeholder={placeholder}
          is12h={is12h}
          required={required}
          accessibilityLabel={`${label} text entry`}
          onHighlightHm={onTypedHighlight}
          onCommitHm={onTypedCommit}
        />

        <View style={[pickerSheetStyles.body, pickerSheetStyles.pickerRow]}>
          {is12h ? (
            <TimeWheelColumn
              data={hour12Data}
              selected={pickHour12}
              onSelect={selectHour12}
              format={formatHour12}
              label="Hour"
              narrow
              accentSoft={accentSoft}
            />
          ) : (
            <TimeWheelColumn
              data={hour24Data}
              selected={pickHour}
              onSelect={selectHour}
              format={formatHour24}
              label="Hour"
              accentSoft={accentSoft}
            />
          )}
          <Text style={pickerSheetStyles.colon}>:</Text>
          <TimeWheelColumn
            data={minuteData}
            selected={pickMinute}
            onSelect={selectMinute}
            format={formatMinute}
            label="Min"
            narrow={is12h}
            accentSoft={accentSoft}
          />
          {is12h ? (
            <TimeWheelColumn
              data={periodData}
              selected={pickPeriod === 'AM' ? 0 : 1}
              onSelect={selectPeriodCode}
              format={formatPeriod}
              label=" "
              narrow
              accentSoft={accentSoft}
            />
          ) : null}
        </View>

        <View style={pickerSheetStyles.footer}>
          <Button
            label="Clear"
            variant="danger"
            onPress={clearTime}
            style={pickerSheetStyles.footerBtn}
          />
          <Button
            label="Done"
            variant="success"
            onPress={applyPicked}
            style={pickerSheetStyles.footerBtn}
          />
        </View>
      </CenteredOverlay>
    </View>
  );
}

/**
 * Owns the sheet type-box text locally so keystrokes do not re-render the
 * wheels; wheel changes sync back through `wheelSyncVersion`.
 */
function TimeSheetTypeBox({
  seedText,
  pickedText,
  wheelSyncVersion,
  placeholder,
  is12h,
  required,
  accessibilityLabel,
  onHighlightHm,
  onCommitHm,
}: {
  seedText: string;
  pickedText: string;
  wheelSyncVersion: number;
  placeholder: string;
  is12h: boolean;
  required: boolean;
  accessibilityLabel: string;
  onHighlightHm: (hm: string) => void;
  onCommitHm: (hm: string | null) => void;
}) {
  const [text, setText] = useState(seedText);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setText(pickedText);
    setError(null);
    // Only wheel changes sync back; typed highlights must keep the typed text.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wheelSyncVersion]);

  function onChangeText(next: string) {
    setText(next);
    setError(null);
    const trimmed = next.trim();
    if (!trimmed) return;
    try {
      const hm = parseTimeToHm(trimmed);
      if (hm) onHighlightHm(hm);
    } catch {
      // Incomplete while typing.
    }
  }

  function commitSheetText() {
    const trimmed = text.trim();
    if (!trimmed) {
      if (required) {
        setError('Time is required.');
        return;
      }
      onCommitHm(null);
      return;
    }
    try {
      const hm = parseTimeToHm(trimmed);
      onCommitHm(hm ?? null);
    } catch (e) {
      setError(
        e instanceof DateFormatError
          ? e.message
          : is12h
            ? 'Use h:mm AM/PM (e.g. 2:30 PM).'
            : 'Use HH:mm (24-hour).',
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
      autoCapitalize="none"
      keyboardType="numbers-and-punctuation"
    />
  );
}
