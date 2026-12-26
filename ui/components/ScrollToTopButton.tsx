import { Ionicons } from '@expo/vector-icons';
import { StyleSheet } from 'react-native';

import { AppPressable } from '@/ui/components/AppPressable';
import { colors, iconSize, layout, space } from '@/ui/theme/tokens';

/** Scroll distance before the button appears. */
export const SCROLL_TO_TOP_THRESHOLD = 120;

const BTN = space[36];

/**
 * List bottom padding while visible so the last row/button can scroll fully
 * above the floating button (bottom token + button height + 8 gap).
 */
export const SCROLL_TO_TOP_CLEARANCE =
  layout.screenBottomPadding + BTN + space[8];

type ScrollToTopButtonProps = {
  visible: boolean;
  onPress: () => void;
};

/**
 * Sits inside the Screen content padding (right edge + bottom padding token),
 * so it never falls into the screen margins or below the safe area.
 */
export function ScrollToTopButton({ visible, onPress }: ScrollToTopButtonProps) {
  if (!visible) return null;

  return (
    <AppPressable
      accessibilityRole="button"
      accessibilityLabel="Scroll to top"
      hitSlop={space[4]}
      onPress={onPress}
      style={({ pressed }) => [styles.btn, pressed && styles.pressed]}
    >
      <Ionicons
        name="chevron-up"
        size={iconSize.chevron}
        color={colors.primaryInk}
      />
    </AppPressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    position: 'absolute',
    right: 0,
    bottom: layout.screenBottomPadding,
    width: BTN,
    height: BTN,
    borderRadius: BTN / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.btnPrimaryBorder,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.28,
    shadowRadius: 4,
    elevation: 4,
    zIndex: 2,
  },
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.96 }],
  },
});
