import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

/**
 * Linked-sheet grain badge (label only). Not a header CTA.
 * One well — do not copy these tokens onto another chip.
 */
export function BudgetPill({ label }: { label: string }) {
  return (
    <View style={styles.well} accessibilityLabel={label}>
      <Text style={styles.label} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  well: {
    alignSelf: 'center',
    paddingVertical: space[6],
    paddingHorizontal: space[10],
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  label: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.primary,
    textAlign: 'center',
  },
});
