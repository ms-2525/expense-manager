import { Ionicons } from '@expo/vector-icons';
import { StyleSheet } from 'react-native';

import { AppPressable } from '@/ui/components/AppPressable';
import { colors, space } from '@/ui/theme/tokens';

const ICON_BTN_SIZE = space[40];

type Props = {
  parsingEnabled: boolean;
  onPress: () => void;
};

/**
 * SMS Helper stack header — parsing / live-notification toggles.
 * Grey icon only when SMS parsing is Off.
 */
export function SmsHelperFeatureHeaderButton({
  parsingEnabled,
  onPress,
}: Props) {
  return (
    <AppPressable
      accessibilityRole="button"
      accessibilityLabel="SMS parsing and live notifications"
      onPress={onPress}
      style={({ pressed }) => [styles.iconBtn, pressed && styles.iconBtnPressed]}
      hitSlop={8}
    >
      <Ionicons
        name="cellular-outline"
        size={22}
        color={parsingEnabled ? colors.textPrimary : colors.textMuted}
      />
    </AppPressable>
  );
}

const styles = StyleSheet.create({
  iconBtn: {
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
    opacity: 0.75,
  },
});
