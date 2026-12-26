import type { RefObject } from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useBufferedTextInput } from '@/ui/components/bufferedTextInput';
import { FieldLabel } from '@/ui/components/FieldLabel';
import { fieldStyles } from '@/ui/components/fieldStyles';
import { LeadingEmoji } from '@/ui/components/LeadingEmoji';
import { MotionView } from '@/ui/motion';
import { colors, fonts, fontSize, space, textStyles } from '@/ui/theme/tokens';

type TextFieldProps = TextInputProps & {
  label: string;
  hint?: string;
  /** Optional color for the title hint (e.g. signed cashback). */
  hintColor?: string;
  /** Middle-dot before (hint) — e.g. cashback amount on the title. */
  hintBullet?: boolean;
  /** Red * after the label for required fields. */
  required?: boolean;
  /** Leading adornment inside the field (e.g. currency symbol or tag `#`). */
  prefix?: string;
  /** `accent` = tag `#` (primary); `soft` = currency-style muted prefix. */
  prefixVariant?: 'soft' | 'accent';
  /** Trailing adornment (e.g. `%` for cashback). */
  suffix?: string;
  /**
   * List-row emoji beside the value (same glyph as ManageRowTitle).
   * Pass resolved glyph, or null/empty while list-row title styling still applies
   * when `listRowPreview` is set.
   */
  leadingEmoji?: string | null;
  /**
   * Opt-in list-row type (15 / titleAboveSubtext) — Account form name only.
   * Manage editors omit this so the box matches other form fields (16 / input).
   * Leading emoji + gap still come from `leadingEmoji` without this flag.
   */
  listRowPreview?: boolean;
  /** Drop bottom margin (e.g. parent modal owns spacing via `gap`). */
  dense?: boolean;
  error?: string | null;
  containerStyle?: StyleProp<ViewStyle>;
  /** Optional settings gear on the field title (master pickers). */
  onGearPress?: () => void;
  gearAccessibilityLabel?: string;
  /** Imperative focus handle for overlay autofocus (buffered input owns the ref). */
  inputRef?: RefObject<TextInput | null>;
};

function noopChange(_text: string): void {}

/** Labeled input matching Phase A form density (prototype field pattern). */
export function TextField({
  label,
  hint,
  hintColor,
  hintBullet,
  required,
  prefix,
  prefixVariant = 'soft',
  suffix,
  leadingEmoji,
  listRowPreview = false,
  dense = false,
  error,
  style,
  containerStyle,
  editable = true,
  onGearPress,
  gearAccessibilityLabel,
  inputRef,
  value,
  onChangeText,
  ...rest
}: TextFieldProps) {
  const showListRow = listRowPreview || leadingEmoji != null;
  const emoji = leadingEmoji?.trim() ? leadingEmoji.trim() : null;
  const textValue = typeof value === 'string' ? value : '';
  const buffered = useBufferedTextInput(
    textValue,
    onChangeText ?? noopChange,
    inputRef,
  );

  return (
    <View style={[fieldStyles.wrap, dense && fieldStyles.wrapDense, containerStyle]}>
      <FieldLabel
        label={label}
        hint={hint}
        hintColor={hintColor}
        hintBullet={hintBullet}
        required={required}
        onGearPress={onGearPress}
        gearAccessibilityLabel={gearAccessibilityLabel}
      />
      <View
        style={[
          fieldStyles.shell,
          showListRow && styles.fieldListRow,
          !editable && fieldStyles.shellDisabled,
          error ? styles.fieldError : null,
        ]}
      >
        {emoji ? <LeadingEmoji emoji={emoji} /> : null}
        {prefix ? (
          <Text
            style={[
              fieldStyles.adornment,
              prefixVariant === 'accent' && fieldStyles.adornmentAccent,
              styles.prefixSpacing,
              prefixVariant === 'accent' && styles.prefixSpacingAccent,
            ]}
            accessibilityElementsHidden={prefixVariant === 'accent'}
          >
            {prefix}
          </Text>
        ) : null}
        <TextInput
          placeholderTextColor={colors.textMuted}
          {...rest}
          ref={buffered.inputRef}
          defaultValue={buffered.defaultValue}
          onChangeText={onChangeText ? buffered.onChangeText : undefined}
          editable={editable}
          style={[
            fieldStyles.valueInput,
            listRowPreview && styles.inputListRow,
            style,
          ]}
        />
        {suffix ? (
          <Text style={[fieldStyles.adornment, styles.suffixSpacing]} accessibilityElementsHidden>
            {suffix}
          </Text>
        ) : null}
      </View>
      {error ? (
        <MotionView>
          <Text style={styles.error}>{error}</Text>
        </MotionView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fieldListRow: {
    gap: space[8],
  },
  fieldError: {
    borderColor: colors.dangerA55,
  },
  prefixSpacing: {
    marginRight: space[8],
  },
  prefixSpacingAccent: {
    marginRight: space[4],
  },
  suffixSpacing: {
    marginLeft: space[8],
  },
  /** Same recipe as ManageRowTitle.rowTitle. */
  inputListRow: {
    ...textStyles.titleAboveSubtext,
    minHeight: space[48],
    paddingVertical: space[12],
    lineHeight: 20,
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : null),
  },
  error: {
    marginTop: space[6],
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
  },
});
