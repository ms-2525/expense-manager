import { StyleSheet, Text } from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

export function BudgetPill({ onPress }: { onPress: () => void }) {
  return (
    <AppPressable
      accessibilityRole="button"
      accessibilityLabel="Open Budget"
      onPress={onPress}
      style={styles.chip}
    >
      <Text style={styles.label}>Budget</Text>
    </AppPressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 34,
    paddingVertical: space[6],
    paddingHorizontal: space[10],
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
    justifyContent: 'center',
  },
  label: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.primary,
  },
});
