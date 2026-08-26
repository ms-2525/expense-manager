/**
 * Primary-soft plus — add a child under a parent group.
 * Default 36px: Settings → Subcategories.
 * Compact 24px: bill-tracker cycle log. Budget parents use a ⋮ menu, not this ring.
 * Not HeaderIconButton (page Add is add-outline).
 */

import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import { colors, iconSize, radii, space } from '@/ui/theme/tokens';

export function GroupAddRing({
  accessibilityLabel,
  onPress,
  disabled = false,
  size = 'default',
}: {
  accessibilityLabel: string;
  onPress: () => void;
  disabled?: boolean;
  size?: 'default' | 'compact';
}) {
  const compact = size === 'compact';
  return (
    <AppPressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      disabled={disabled}
      hitSlop={8}
      style={({ pressed }) => [styles.hit, pressed && styles.pressed]}
    >
      <View
        style={[styles.ring, compact && styles.ringCompact]}
        pointerEvents="none"
      >
        <Ionicons
          name="add"
          size={compact ? iconSize.chevron : iconSize.header}
          color={colors.primaryBright}
        />
      </View>
    </AppPressable>
  );
}

const styles = StyleSheet.create({
  hit: { flexShrink: 0 },
  pressed: { opacity: 0.75 },
  ring: {
    width: space[36],
    height: space[36],
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.primaryBright,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringCompact: {
    width: space[24],
    height: space[24],
  },
});
