/**
 * Same Search… well as pickers, plus a close X (transaction search chrome).
 */

import { StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { AppPressable } from '@/ui/components/AppPressable';
import { fieldStyles, fieldValueTypography } from '@/ui/components/fieldStyles';
import { colors, iconSize, space } from '@/ui/theme/tokens';

export function ManageListSearchField({
  value,
  onChangeText,
  onClose,
}: {
  value: string;
  onChangeText: (query: string) => void;
  onClose: () => void;
}) {
  return (
    <View style={[fieldStyles.sheetSearch, styles.well]}>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder="Search…"
        placeholderTextColor={colors.textMuted}
        style={styles.input}
        autoCorrect={false}
        autoCapitalize="none"
        autoFocus
        accessibilityLabel="Search"
      />
      <AppPressable
        accessibilityRole="button"
        accessibilityLabel="Close search"
        onPress={onClose}
        hitSlop={8}
      >
        <Ionicons name="close-circle" size={iconSize.close} color={colors.textMuted} />
      </AppPressable>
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
});
