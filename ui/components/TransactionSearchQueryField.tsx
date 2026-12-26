/**
 * Transaction search header well on Search + Apply cashback %.
 * Sheet Search… is SearchQueryField. Do not copy this well.
 */

import type { RefObject } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useBufferedTextInput } from '@/ui/components/bufferedTextInput';
import { SearchQueryClearButton } from '@/ui/components/SearchQueryField';
import { colors, fonts, fontSize, iconSize, radii, space } from '@/ui/theme/tokens';

export function TransactionSearchQueryField({
  value,
  onChangeText,
  inputRef,
}: {
  value: string;
  onChangeText: (query: string) => void;
  inputRef: RefObject<TextInput | null>;
}) {
  const buffered = useBufferedTextInput(value, onChangeText, inputRef);

  return (
    <View style={styles.well}>
      <Ionicons name="search" size={iconSize.chevron} color={colors.textMuted} />
      <TextInput
        ref={buffered.inputRef}
        defaultValue={buffered.defaultValue}
        onChangeText={buffered.onChangeText}
        placeholder="Search transactions"
        placeholderTextColor={colors.textMuted}
        style={styles.input}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
      />
      <View testID="search-clear-slot" style={styles.clearSlot}>
        {value ? (
          <SearchQueryClearButton
            inputRef={buffered.inputRef}
            onClear={() => buffered.applyExternalText('')}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  well: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    minHeight: 44,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    paddingHorizontal: space[12],
  },
  input: {
    flex: 1,
    minWidth: 0,
    fontFamily: fonts.medium,
    fontSize: fontSize.body,
    color: colors.textPrimary,
    paddingVertical: space[8],
  },
  clearSlot: {
    width: iconSize.close,
    height: iconSize.close,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
});
