/**
 * Remarks / Notes field with optional past-note suggestions.
 * Single place for transaction + recurring forms (and read-only detail).
 *
 * Suggestions: same account + category, fuzzy match like Search, after 1 char.
 * Tick inside the field keeps typed text and closes the list.
 * Blur / pick also closes the list.
 */

import { Ionicons } from '@expo/vector-icons';
import { useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import { filterNoteSuggestions } from '@/domain/transactions';
import { AppPressable } from '@/ui/components/AppPressable';
import { FieldLabel } from '@/ui/components/FieldLabel';
import { fieldStyles } from '@/ui/components/fieldStyles';
import { useRemarkSuggestions } from '@/ui/hooks/useRemarkSuggestions';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

export type RemarksFieldProps = {
  label?: string;
  value: string;
  onChangeText: (text: string) => void;
  /** Required with categoryId for suggestions. */
  accountId?: string | null;
  categoryId?: string | null;
  placeholder?: string;
  editable?: boolean;
  multiline?: boolean;
  numberOfLines?: number;
  style?: StyleProp<TextStyle>;
  containerStyle?: StyleProp<ViewStyle>;
};

export function RemarksField({
  label = 'Remarks',
  value,
  onChangeText,
  accountId = null,
  categoryId = null,
  placeholder = 'Notes…',
  editable = true,
  multiline = true,
  numberOfLines = 4,
  style,
  containerStyle,
}: RemarksFieldProps) {
  const suggestionsEnabled = editable && !!accountId && !!categoryId;
  const pastNotes = useRemarkSuggestions(
    accountId,
    categoryId,
    suggestionsEnabled,
  );

  const [listHidden, setListHidden] = useState(false);
  const blurCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const suggestions = suggestionsEnabled
    ? filterNoteSuggestions(value, pastNotes, 1)
    : [];
  const showList = suggestions.length > 0 && !listHidden;

  function clearBlurTimer() {
    if (blurCloseTimer.current) {
      clearTimeout(blurCloseTimer.current);
      blurCloseTimer.current = null;
    }
  }

  function hideList() {
    clearBlurTimer();
    setListHidden(true);
  }

  function handleChange(next: string) {
    clearBlurTimer();
    setListHidden(false);
    onChangeText(next);
  }

  function handleBlur() {
    clearBlurTimer();
    blurCloseTimer.current = setTimeout(() => {
      setListHidden(true);
      blurCloseTimer.current = null;
    }, 180);
  }

  function handleFocus() {
    clearBlurTimer();
    if (suggestions.length > 0) setListHidden(false);
  }

  function acceptTyped() {
    hideList();
  }

  function pick(note: string) {
    hideList();
    onChangeText(note);
  }

  return (
    <View
      style={[
        fieldStyles.wrap,
        containerStyle,
      ]}
    >
      <FieldLabel label={label} />
      <View style={styles.fieldStack}>
        <View
          style={[
            fieldStyles.shell,
            styles.shell,
            !editable && fieldStyles.shellDisabled,
          ]}
        >
          <TextInput
            value={value}
            onChangeText={handleChange}
            onBlur={handleBlur}
            onFocus={handleFocus}
            placeholder={placeholder}
            placeholderTextColor={colors.textMuted}
            editable={editable}
            multiline={multiline}
            numberOfLines={numberOfLines}
            style={[styles.input, style]}
          />
          {showList ? (
            <AppPressable
              accessibilityRole="button"
              accessibilityLabel="Keep typed notes and hide suggestions"
              onPressIn={clearBlurTimer}
              onPress={acceptTyped}
              style={styles.tickBtn}
            >
              <Ionicons
                name="checkmark-circle"
                size={26}
                color={colors.moneyPositive}
              />
            </AppPressable>
          ) : null}
        </View>
        {showList ? (
          <View style={styles.dropdown}>
            {suggestions.map((s) => (
              <AppPressable
                key={s}
                accessibilityRole="button"
                accessibilityLabel={`Use note: ${s}`}
                onPressIn={clearBlurTimer}
                onPress={() => pick(s)}
                style={styles.row}
              >
                <Text style={styles.rowText} numberOfLines={2}>
                  {s}
                </Text>
              </AppPressable>
            ))}
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fieldStack: {
    position: 'relative',
    zIndex: 2,
  },
  shell: {
    alignItems: 'flex-start',
    minHeight: 88,
    paddingVertical: space[8],
  },
  input: {
    flex: 1,
    minHeight: 72,
    padding: 0,
    margin: 0,
    textAlignVertical: 'top',
    fontFamily: fonts.regular,
    fontSize: fontSize.input,
    color: colors.textPrimary,
  },
  tickBtn: {
    marginLeft: space[8],
    marginTop: space[2],
    padding: space[2],
  },
  dropdown: {
    marginTop: space[6],
    borderRadius: radii.md,
    backgroundColor: colors.surfaceHighlight,
    borderWidth: 1,
    borderColor: colors.fieldBorder,
    overflow: 'hidden',
  },
  row: {
    paddingVertical: space[12],
    paddingHorizontal: space[14],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.strokeStrong,
  },
  rowText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.base,
    color: colors.textPrimary,
  },
});
