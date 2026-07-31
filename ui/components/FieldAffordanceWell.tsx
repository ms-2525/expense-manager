import type { ComponentProps } from 'react';
import { Ionicons } from '@expo/vector-icons';
import {
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type TextStyle,
} from 'react-native';

import { colors, iconSize, layout } from '@/ui/theme/tokens';

type FieldAffordanceWellProps = {
  icon: ComponentProps<typeof Ionicons>['name'];
  /** Divider sits on the inner edge — left well → right edge; right well → left edge. */
  side: 'left' | 'right';
  accessibilityLabel: string;
  onPress: () => void;
  accentColor?: string;
  accentSoft?: string;
  disabled?: boolean;
  iconStyle?: StyleProp<TextStyle>;
};

/**
 * Calendar / clock tap target on DateField + TimeField.
 * Shared well width, divider, and glyph size — see `layout.fieldAffordanceWidth`.
 */
export function FieldAffordanceWell({
  icon,
  side,
  accessibilityLabel,
  onPress,
  accentColor = colors.primaryBright,
  accentSoft = colors.primarySoft,
  disabled = false,
  iconStyle,
}: FieldAffordanceWellProps) {
  return (
    <View style={[styles.well, { backgroundColor: accentSoft }]}>
      <View
        style={[
          styles.divider,
          side === 'left' ? styles.dividerInnerRight : styles.dividerInnerLeft,
          { backgroundColor: accentColor },
        ]}
        pointerEvents="none"
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [
          styles.hit,
          pressed && !disabled && { backgroundColor: accentSoft },
        ]}
      >
        <Ionicons
          name={icon}
          size={iconSize.fieldAffordance}
          color={accentColor}
          style={iconStyle}
        />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  well: {
    width: layout.fieldAffordanceWidth,
    minWidth: layout.fieldAffordanceWidth,
    height: '100%',
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  divider: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1.65,
  },
  dividerInnerLeft: {
    left: 0,
  },
  dividerInnerRight: {
    right: 0,
  },
  hit: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
