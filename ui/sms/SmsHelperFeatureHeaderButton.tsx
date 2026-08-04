/**
 * SMS Helper stack header — parsing / live-notification toggles.
 * Same white circular chrome as Search / Add / Back (`HeaderIconButton`).
 * Grey icon only when SMS parsing is Off.
 */

import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { AppPressable } from '@/ui/components/AppPressable';
import { HEADER_ICON_PRESSED_OPACITY } from '@/ui/components/AppHeader';
import { colors, space } from '@/ui/theme/tokens';

const ICON_BTN_SIZE = space[40];

type Props = {
  parsingEnabled: boolean;
  onPress: () => void;
};

export function SmsHelperFeatureHeaderButton({
  parsingEnabled,
  onPress,
}: Props) {
  return (
    <AppPressable
      accessibilityRole="button"
      accessibilityLabel="SMS parsing and live notifications"
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconBtn,
        pressed && styles.iconBtnPressed,
      ]}
      hitSlop={8}
    >
      {/* Nested ring — same as HeaderIconButton (border on Pressable misses on Android). */}
      <View style={styles.iconBtnRing} pointerEvents="none">
        <Ionicons
          name="toggle-outline"
          size={22}
          color={parsingEnabled ? colors.textPrimary : colors.textMuted}
        />
      </View>
    </AppPressable>
  );
}

const styles = StyleSheet.create({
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
  iconBtnPressed: {
    opacity: HEADER_ICON_PRESSED_OPACITY,
  },
});
