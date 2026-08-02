import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { AppPressable } from '@/ui/components/AppPressable';
import { useSms } from '@/ui/sms/SmsProvider';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

const ICON_BTN_SIZE = space[40];

type SmsHeaderIconButtonProps = {
  accessibilityLabel: string;
  onPress: () => void;
  /** When set, pending count is scoped to that account inbox. */
  accountId?: string;
};

/**
 * SMS inbox entry — purple ring + "!" when permission missing;
 * numeric badge when candidates are waiting.
 */
export function SmsHeaderIconButton({
  accessibilityLabel,
  onPress,
  accountId,
}: SmsHeaderIconButtonProps) {
  const { featureAvailable, permissionStatus, pendingCount } = useSms();
  const needsPermission =
    featureAvailable &&
    permissionStatus !== 'granted' &&
    permissionStatus !== 'unknown';
  const count =
    !needsPermission && permissionStatus === 'granted'
      ? pendingCount(accountId)
      : 0;

  return (
    <View style={styles.wrap}>
      <AppPressable
        accessibilityRole="button"
        accessibilityLabel={
          needsPermission
            ? `${accessibilityLabel}, SMS permission required`
            : count > 0
              ? `${accessibilityLabel}, ${count} pending`
              : accessibilityLabel
        }
        onPress={onPress}
        style={({ pressed }) => [styles.iconBtn, pressed && styles.iconBtnPressed]}
        hitSlop={8}
      >
        <View
          style={[
            styles.iconBtnRing,
            (needsPermission || count > 0) && styles.iconBtnRingAlert,
          ]}
          pointerEvents="none"
        >
          <Ionicons
            name="chatbubble-ellipses-outline"
            size={22}
            color={
              needsPermission || count > 0
                ? colors.accentPurple
                : colors.textPrimary
            }
          />
        </View>
      </AppPressable>
      {needsPermission ? (
        <View style={styles.badge} pointerEvents="none">
          <Text style={styles.badgeText}>!</Text>
        </View>
      ) : count > 0 ? (
        <View style={styles.countBadge} pointerEvents="none">
          <Text style={styles.countBadgeText}>
            {count > 9 ? '9+' : String(count)}
          </Text>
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
  iconBtnPressed: {
    opacity: 0.75,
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
  countBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: colors.moneyNegative,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.background,
  },
  countBadgeText: {
    fontFamily: fonts.bold,
    fontSize: 10,
    lineHeight: 12,
    color: colors.textPrimary,
  },
});
