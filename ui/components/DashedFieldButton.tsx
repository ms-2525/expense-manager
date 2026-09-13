/**
 * Full-width dashed field — Analysis “View all categories”,
 * Archive Show/Hide, Load next N, months-hub Recent Transactions.
 * Do not fork another dashed outline.
 *
 * Optional `accent` recolors wash + dashed border + label (SMS Helper
 * keyword add rows match their section colour). Omitted = default blue.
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
  /**
   * Wash + dashed border + label recolor. All-or-nothing per key —
   * omitted keys keep the default blue chrome.
   */
  accent?: {
    borderColor?: string;
    backgroundColor?: string;
    textColor?: string;
  };
};

export function DashedFieldButton({
  label,
  onPress,
  accessibilityLabel,
  accessibilityState,
  style,
  accent,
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
      <View
        style={[
          dashedButtonChrome.field,
          accent?.borderColor
            ? { borderColor: accent.borderColor }
            : null,
          accent?.backgroundColor
            ? { backgroundColor: accent.backgroundColor }
            : null,
        ]}
        collapsable={false}
        pointerEvents="none"
      >
        <Text
          style={[
            dashedButtonChrome.label,
            accent?.textColor ? { color: accent.textColor } : null,
          ]}
        >
          {label}
        </Text>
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
