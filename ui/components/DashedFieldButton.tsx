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
  View,
  type ViewStyle,
} from 'react-native';

import {
  AppPressable,
  FORM_ACTION_PRESS_PROPS,
} from '@/ui/components/AppPressable';
import { dashedButtonChrome } from '@/ui/components/dashedButtonChrome';
import { radii } from '@/ui/theme/tokens';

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
      {...FORM_ACTION_PRESS_PROPS}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={accessibilityState}
      onPress={onPress}
      style={[styles.pressable, style]}
    >
      <View style={dashedButtonChrome.field} collapsable={false} pointerEvents="none">
        <Text style={dashedButtonChrome.label}>{label}</Text>
      </View>
    </AppPressable>
  );
}

const styles = StyleSheet.create({
  pressable: {
    overflow: 'hidden',
    borderRadius: radii.md,
  },
});
