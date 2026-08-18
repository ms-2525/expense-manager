/**
 * Full-width dashed field — Analysis “View all categories”,
 * Archive Show/Hide, Load next N, months-hub Recent Transactions.
 * Do not fork another dashed outline.
 */

import {
  type AccessibilityState,
  type StyleProp,
  StyleSheet,
  Text,
  type ViewStyle,
} from 'react-native';

import { AppPressable } from '@/ui/components/AppPressable';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

type DashedFieldButtonProps = {
  label: string;
  onPress: () => void;
  accessibilityLabel?: string;
  accessibilityState?: AccessibilityState;
  style?: StyleProp<ViewStyle>;
};

export function DashedFieldButton({
  label,
  onPress,
  accessibilityLabel,
  accessibilityState,
  style,
}: DashedFieldButtonProps) {
  return (
    <AppPressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={accessibilityState}
      onPress={onPress}
      style={[styles.field, style]}
    >
      <Text style={styles.label}>{label}</Text>
    </AppPressable>
  );
}

const styles = StyleSheet.create({
  field: {
    paddingVertical: space[10],
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.strokeStrong,
    alignItems: 'center',
  },
  label: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    color: colors.primaryBright,
  },
});
