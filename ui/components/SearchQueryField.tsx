/**
 * Shared Search… well (`fieldStyles.sheetSearch`).
 * Settings / SMS pass `onClose` (always-visible X dismisses the box).
 * Always-on fields (Filters, SelectField, Tags) omit it: X appears when typed
 * and writes `''` (does not change the pick).
 * Page Notes/T-id search is `TransactionSearchQueryField` — not this well.
 * Typing uses `useBufferedTextInput` (do not pass controlled `value` — Android
 * IME duplicates keys when a slow parent echo overwrites native text).
 */

import { type RefObject } from 'react';
import {
  Keyboard,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { AppPressable } from '@/ui/components/AppPressable';
import { useBufferedTextInput } from '@/ui/components/bufferedTextInput';
import { fieldStyles, fieldValueTypography } from '@/ui/components/fieldStyles';
import { colors, iconSize, space } from '@/ui/theme/tokens';

export function hideSearchKeyboard(input?: { blur: () => void } | null): void {
  input?.blur();
  Keyboard.dismiss();
}

export function SearchQueryClearButton({
  inputRef,
  onClear,
  accessibilityLabel = 'Clear search',
}: {
  inputRef?: RefObject<{ blur: () => void } | null>;
  onClear: () => void;
  accessibilityLabel?: string;
}) {
  function hide() {
    hideSearchKeyboard(inputRef?.current);
  }
  return (
    <AppPressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPressIn={hide}
      onPress={() => {
        hide();
        onClear();
      }}
      hitSlop={8}
    >
      <Ionicons name="close-circle" size={iconSize.close} color={colors.textMuted} />
    </AppPressable>
  );
}

export function SearchQueryField({
  value,
  onChangeText,
  onClose,
  autoFocus = true,
  accessibilityLabel = 'Search',
  style,
}: {
  value: string;
  onChangeText: (query: string) => void;
  /** Always-visible X that dismisses the box. Omit to clear typed text only. */
  onClose?: () => void;
  autoFocus?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const buffered = useBufferedTextInput(value, onChangeText);
  const showX = onClose != null || value.length > 0;

  return (
    <View style={[fieldStyles.sheetSearch, styles.well, style]}>
      <TextInput
        ref={buffered.inputRef}
        defaultValue={buffered.defaultValue}
        onChangeText={buffered.onChangeText}
        placeholder="Search…"
        placeholderTextColor={colors.textMuted}
        style={styles.input}
        autoCorrect={false}
        autoCapitalize="none"
        autoFocus={autoFocus}
        accessibilityLabel={accessibilityLabel}
      />
      <View testID="search-clear-slot" style={styles.clearSlot}>
        {showX ? (
          <SearchQueryClearButton
            inputRef={buffered.inputRef}
            accessibilityLabel={onClose ? 'Close search' : 'Clear search'}
            onClear={() => {
              if (onClose) onClose();
              else buffered.applyExternalText('');
            }}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  well: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
  },
  input: {
    flex: 1,
    minWidth: 0,
    padding: 0,
    ...fieldValueTypography,
  },
  /** Always reserved so the first character does not shrink the input (Android IME). */
  clearSlot: {
    width: iconSize.close,
    height: iconSize.close,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
});
