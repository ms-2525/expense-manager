import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { AppPressable } from '@/ui/components/AppPressable';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

const ICON_BTN_SIZE = space[40];

type Props = {
  needsAttention: boolean;
  onPress: () => void;
};

/**
 * Account types stack header — bell + purple ring when reminder is on but
 * notification permission is missing (same language as SMS permissions).
 */
export function CardPaymentReminderHeaderButton({
  needsAttention,
  onPress,
}: Props) {
  return (
    <View style={styles.wrap}>
      <AppPressable
        accessibilityRole="button"
        accessibilityLabel={
          needsAttention
            ? 'Card payment reminder, notification permission needed'
            : 'Card payment reminder'
        }
        onPress={onPress}
        style={({ pressed }) => [styles.iconBtn, pressed && styles.iconBtnPressed]}
        hitSlop={8}
      >
        <View
          style={[
            styles.iconBtnRing,
            needsAttention && styles.iconBtnRingAlert,
          ]}
          pointerEvents="none"
        >
          <Ionicons
            name="notifications-outline"
            size={22}
            color={
              needsAttention ? colors.accentPurple : colors.textPrimary
            }
          />
        </View>
      </AppPressable>
      {needsAttention ? (
        <View style={styles.badge} pointerEvents="none">
          <Text style={styles.badgeText}>!</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'relative',
    overflow: 'visible',
  },
  iconBtn: {
    width: ICON_BTN_SIZE,
    height: ICON_BTN_SIZE,
    borderRadius: ICON_BTN_SIZE / 2,
    overflow: 'visible',
  },
  iconBtnPressed: {
    opacity: 0.75,
  },
  iconBtnRing: {
    width: ICON_BTN_SIZE,
    height: ICON_BTN_SIZE,
    borderRadius: ICON_BTN_SIZE / 2,
    borderWidth: 1,
    borderColor: colors.textMuted,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnRingAlert: {
    borderColor: colors.accentPurple,
    backgroundColor: colors.accentPurpleSoft,
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 3,
    backgroundColor: colors.accentPurple,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.background,
  },
  badgeText: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    lineHeight: 12,
    color: colors.background,
  },
});
