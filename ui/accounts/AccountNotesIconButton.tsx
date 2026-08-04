/**
 * Sticky-note ring for account notes entry (ticket 19).
 * Same circular chrome as HeaderIconButton; MaterialCommunityIcons
 * note-outline / note (Ionicons has no sticky-note pair).
 * Outline vs filled is the icon glyph — not a second ring style.
 */

import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import {
  accountNotesIconName,
  type AccountNotesIconName,
} from '@/domain/accountNotes';
import { AppPressable } from '@/ui/components/AppPressable';
import { HEADER_ICON_PRESSED_OPACITY } from '@/ui/components/AppHeader';
import { colors, space } from '@/ui/theme/tokens';

const ICON_BTN_SIZE = space[40];

type AccountNotesIconButtonProps = {
  hasNotes: boolean;
  onPress: () => void;
  accessibilityLabel?: string;
  disabled?: boolean;
};

export function AccountNotesIconButton({
  hasNotes,
  onPress,
  accessibilityLabel = hasNotes ? 'Account notes' : 'Add account notes',
  disabled = false,
}: AccountNotesIconButtonProps) {
  const icon: AccountNotesIconName = accountNotesIconName(hasNotes);

  return (
    <AppPressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [
        styles.iconBtn,
        disabled && styles.iconBtnDisabled,
        pressed && !disabled && styles.iconBtnPressed,
      ]}
    >
      <View style={styles.iconBtnRing} pointerEvents="none">
        <MaterialCommunityIcons
          name={icon}
          size={22}
          color={colors.textPrimary}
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
  iconBtnDisabled: {
    opacity: 0.35,
  },
  iconBtnPressed: {
    opacity: HEADER_ICON_PRESSED_OPACITY,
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
});
