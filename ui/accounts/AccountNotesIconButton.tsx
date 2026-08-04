/**
 * Sticky-note ring for account notes entry (ticket 19).
 * Same circular chrome as HeaderIconButton; MaterialCommunityIcons
 * note-outline / note (Ionicons has no sticky-note pair).
 */

import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import {
  accountNotesIconName,
  type AccountNotesIconName,
} from '@/domain/accountNotes';
import {
  HEADER_ICON_PRESSED_OPACITY,
} from '@/ui/components/AppHeader';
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
      <View
        style={[styles.iconBtnRing, hasNotes && styles.iconBtnRingFilled]}
        pointerEvents="none"
      >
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnDisabled: {
    opacity: 0.4,
  },
  iconBtnPressed: {
    opacity: HEADER_ICON_PRESSED_OPACITY,
  },
  iconBtnRing: {
    width: ICON_BTN_SIZE,
    height: ICON_BTN_SIZE,
    borderRadius: ICON_BTN_SIZE / 2,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    backgroundColor: 'rgba(255,255,255,0.03)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnRingFilled: {
    borderColor: 'rgba(61,130,255,0.45)',
    backgroundColor: 'rgba(28,108,255,0.16)',
  },
});
