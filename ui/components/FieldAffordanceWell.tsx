import type { ComponentProps } from 'react';
import { Ionicons } from '@expo/vector-icons';
import {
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
  accentColor?: string;
  accentSoft?: string;
  iconStyle?: StyleProp<TextStyle>;
};

/**
 * Calendar / clock **glyph well only** (visual).
 * The parent field owns one full-row press layer — this well never steals taps.
 * Shared well width, divider, and glyph size — see `layout.fieldAffordanceWidth`.
 */
export function FieldAffordanceWell({
  icon,
  side,
  accentColor = colors.primaryBright,
  accentSoft = colors.primarySoft,
  iconStyle,
}: FieldAffordanceWellProps) {
  return (
    <View
      style={[styles.well, { backgroundColor: accentSoft }]}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View
        style={[
          styles.divider,
          side === 'left' ? styles.dividerInnerRight : styles.dividerInnerLeft,
          { backgroundColor: accentColor },
        ]}
      />
      <Ionicons
        name={icon}
        size={iconSize.fieldAffordance}
        color={accentColor}
        style={iconStyle}
      />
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
});
