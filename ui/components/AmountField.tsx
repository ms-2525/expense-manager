import { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type NativeSyntheticEvent,
  type TextInputSelectionChangeEventData,
} from 'react-native';

import {
  processAmountInput,
  type AmountDisplayFormat,
} from '@/domain/money';
import { FieldLabel } from '@/ui/components/FieldLabel';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

type AmountFieldProps = {
  label: string;
  value: string;
  amountDisplayFormat: AmountDisplayFormat;
  currencySymbol?: string;
  hint?: string;
  editable?: boolean;
  onChangeValue: (next: string) => void;
};

type Selection = { start: number; end: number };

/** Digits after the decimal point (ignores any non-digits). */
function fractionDigitCount(value: string): number {
  const dot = value.lastIndexOf('.');
  if (dot === -1) return 0;
  return value.slice(dot + 1).replace(/\D/g, '').length;
}

/**
 * Native maxLength only when the user is appending at the end and already
 * has 2 decimal places. That blocks a 3rd decimal from ever landing, without
 * locking the field during normal integer typing (which previously ate digits
 * when selection/maxLength got out of sync with comma grouping).
 */
function decimalAppendMaxLength(
  value: string,
  format: AmountDisplayFormat,
  selection: Selection,
): number | undefined {
  if (format === 'integer') return undefined;
  if (fractionDigitCount(value) < 2) return undefined;
  // Only when caret is collapsed at the end (appending).
  if (selection.start !== selection.end) return undefined;
  if (selection.start !== value.length) return undefined;
  // Guard: selection must be in range of current value.
  if (selection.start > value.length) return undefined;
  return value.length;
}

/**
 * Amount input: max 2 decimals (or none in integer mode), live grouping commas.
 * Extra decimals are blocked at the native maxLength level when appending.
 */
export function AmountField({
  label,
  value,
  amountDisplayFormat,
  currencySymbol = '₹',
  hint,
  editable = true,
  onChangeValue,
}: AmountFieldProps) {
  const [selection, setSelection] = useState<Selection>({
    start: value.length,
    end: value.length,
  });

  // Keep caret range valid when commas reformat / value shrinks.
  useEffect(() => {
    setSelection((prev) => {
      if (prev.start <= value.length && prev.end <= value.length) return prev;
      return { start: value.length, end: value.length };
    });
  }, [value]);

  const isInteger = amountDisplayFormat === 'integer';
  const maxLength = decimalAppendMaxLength(
    value,
    amountDisplayFormat,
    selection,
  );

  function onSelectionChange(
    e: NativeSyntheticEvent<TextInputSelectionChangeEventData>,
  ) {
    setSelection(e.nativeEvent.selection);
  }

  function onChangeText(raw: string) {
    const next = processAmountInput(raw, amountDisplayFormat);
    onChangeValue(next);
    // After reformat, place caret at end if we grew/shrunk (grouping).
    // Selection will also update from onSelectionChange when the user moves it.
  }

  return (
    <View style={styles.wrap}>
      <FieldLabel label={label} hint={hint} />
      <View style={[styles.field, !editable && styles.fieldDisabled]}>
        <Text style={styles.prefix}>{currencySymbol}</Text>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          onSelectionChange={onSelectionChange}
          placeholder={isInteger ? '0' : '0.00'}
          placeholderTextColor={colors.textMuted}
          keyboardType={isInteger ? 'number-pad' : 'decimal-pad'}
          maxLength={maxLength}
          editable={editable}
          style={styles.input}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: space[16],
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: space[52],
    borderRadius: radii.md,
    backgroundColor: 'rgba(0, 8, 20, 0.45)',
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    paddingHorizontal: space[14],
  },
  fieldDisabled: {
    opacity: 0.55,
  },
  prefix: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.lg,
    color: colors.textSoft,
    marginRight: space[8],
  },
  input: {
    flex: 1,
    minHeight: space[48],
    fontFamily: fonts.medium,
    fontSize: fontSize.body,
    color: colors.textPrimary,
    paddingVertical: space[12],
  },
});
