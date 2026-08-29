/**
 * Full-width dashed field — Analysis “View all categories”,
 * Archive Show/Hide, Load next N, months-hub Recent Transactions.
 * Do not fork another dashed outline.
 */

import {
  type AccessibilityState,
  type StyleProp,
  Text,
  type ViewStyle,
} from 'react-native';

import { AppPressable } from '@/ui/components/AppPressable';
import { dashedButtonChrome } from '@/ui/components/dashedButtonChrome';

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
      style={[dashedButtonChrome.field, style]}
    >
      <Text style={dashedButtonChrome.label}>{label}</Text>
    </AppPressable>
  );
}
