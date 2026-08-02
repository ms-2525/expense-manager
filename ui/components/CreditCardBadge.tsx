/**
 * Shared “CC ✓” pill — account type credit-card behaviour (SelectField, type list, Home).
 */

import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

type CreditCardBadgeProps = {
  /** Tighter padding for inline field chrome. */
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function CreditCardBadge({ compact = false, style }: CreditCardBadgeProps) {
  return (
    <View
      style={[styles.badge, compact && styles.badgeCompact, style]}
      accessibilityLabel="Credit card"
    >
      <Text style={styles.text}>CC</Text>
      <Ionicons
        name="checkmark"
        size={compact ? 12 : 13}
        color={colors.primaryBright}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: space[8],
    paddingVertical: space[4],
    borderRadius: radii.pill,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: 'rgba(61, 130, 255, 0.35)',
  },
  badgeCompact: {
    paddingVertical: space[2],
  },
  text: {
    fontFamily: fonts.bold,
    fontSize: fontSize['2xs'],
    letterSpacing: 0.4,
    color: colors.primaryBright,
  },
});
