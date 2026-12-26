/**
 * Soft blue credit-card marker — same chrome as Home account cards.
 * With `onPress`: tappable doorway to Cards (Home only).
 * Without: display-only marker (Account Types, type picker, …).
 */

import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import type { HubWarningKind } from '@/domain/creditCardStatus';
import { colors, iconSize, radii, space } from '@/ui/theme/tokens';

type CreditCardBadgeProps = {
  /** Home only — opens Cards for this account. Omit elsewhere (marker only). */
  onPress?: () => void;
  /** Home credit-card warning triangle (orange due soon, red overdue). */
  warning?: HubWarningKind | null;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

export function CreditCardBadge({
  onPress,
  warning = null,
  accessibilityLabel = warning === 'overdue'
    ? 'Credit card overdue'
    : warning === 'due_soon'
      ? 'Credit card payment due'
      : 'Credit card',
  style,
}: CreditCardBadgeProps) {
  const icon = warning ? (
    <Ionicons
      name="warning"
      size={iconSize.tab}
      color={warning === 'overdue' ? colors.moneyNegative : colors.accentOrange}
    />
  ) : (
    <Ionicons name="card-outline" size={iconSize.tab} color={colors.primaryInk} />
  );

  if (onPress) {
    return (
      <AppPressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        hitSlop={6}
        style={({ pressed }) => [
          styles.face,
          style,
          pressed && styles.pressed,
        ]}
      >
        {icon}
      </AppPressable>
    );
  }

  return (
    <View
      accessibilityLabel={accessibilityLabel}
      accessible
      style={[styles.face, style]}
    >
      {icon}
    </View>
  );
}

const styles = StyleSheet.create({
  face: {
    flexShrink: 0,
    width: space[32],
    height: space[32],
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryGlow,
  },
  pressed: {
    opacity: 0.88,
  },
});
