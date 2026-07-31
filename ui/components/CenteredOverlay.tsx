/**
 * Full-screen dimmed modal shell: backdrop + card centered in free space.
 *
 * The card is hard-clamped to the free band (screen minus top/side/bottom pads
 * and keyboard). Scrollbar sits on the card’s right edge; padding belongs in
 * `bodyStyle` (scroll content), not around the ScrollView.
 *
 * Fabric: Modal is always mounted via {@link OverlayPortal} at the app root so
 * call sites under KeyboardAwareScroll / lists cannot reparent children.
 *
 * Layout: root is sized from useWindowDimensions (not flex:1 alone). Modal’s
 * first flex pass often has incomplete height, so centered content paints in
 * the wrong place for a frame then snaps — same class of bug as AmountCalculator.
 */

import { type ReactNode, useEffect, useMemo, useState } from 'react';
import {
  Keyboard,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OverlayPortal } from '@/ui/overlay/OverlayHost';
import { colors, radii, space } from '@/ui/theme/tokens';

/** Gap from screen / keyboard edges so the card never kisses the border. */
const EDGE_PAD = space[24];

export type CenteredOverlayProps = {
  visible: boolean;
  onDismiss: () => void;
  children: ReactNode;
  /**
   * Chrome on the card shell (borderColor, backgroundColor, …).
   * Do **not** put padding here — that insets the scrollbar. Use `bodyStyle`.
   */
  cardStyle?: StyleProp<ViewStyle>;
  /** Padding / gap for the scroll body (inside the card, under the scrollbar). */
  bodyStyle?: StyleProp<ViewStyle>;
  /** When false, backdrop taps do not dismiss (e.g. busy dialogs). */
  dismissOnBackdrop?: boolean;
};

export function CenteredOverlay({
  visible,
  onDismiss,
  children,
  cardStyle,
  bodyStyle,
  dismissOnBackdrop = true,
}: CenteredOverlayProps) {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    if (!visible) {
      setKeyboardHeight(0);
      return;
    }

    if (Platform.OS !== 'android') {
      setKeyboardHeight(0);
      return;
    }

    const onShow = Keyboard.addListener('keyboardDidShow', (e) => {
      const h = e.endCoordinates?.height;
      if (h != null && Number.isFinite(h) && h > 0) {
        setKeyboardHeight(h);
      }
    });
    const onHide = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardHeight(0);
    });

    return () => {
      onShow.remove();
      onHide.remove();
      setKeyboardHeight(0);
    };
  }, [visible]);

  const topPad = insets.top + EDGE_PAD;
  const bottomPad =
    keyboardHeight > 0
      ? keyboardHeight + EDGE_PAD
      : insets.bottom + EDGE_PAD;

  const maxCardHeight = useMemo(
    () => Math.max(windowHeight - topPad - bottomPad, 120),
    [windowHeight, topPad, bottomPad],
  );

  // Keep Modal out of the tree when closed (hidden Modal + KASV was a crash path).
  if (!visible) {
    return null;
  }

  return (
    <OverlayPortal>
      <Modal
        visible
        transparent
        // Fade + hard-unmount races Fabric mount ops on Android; none is safer.
        animationType={Platform.OS === 'android' ? 'none' : 'fade'}
        statusBarTranslucent
        onRequestClose={onDismiss}
      >
        <View
          collapsable={false}
          style={[
            styles.root,
            {
              // Known size on first paint — avoid flex:1 first-frame center jump.
              width: windowWidth,
              height: windowHeight,
              paddingTop: topPad,
              paddingBottom: bottomPad,
            },
          ]}
          accessibilityViewIsModal
        >
          <Pressable
            style={styles.backdrop}
            onPress={dismissOnBackdrop ? onDismiss : undefined}
            accessibilityRole="button"
            accessibilityLabel="Dismiss"
          />
          <View
            style={[styles.frame, { maxHeight: maxCardHeight }]}
            pointerEvents="box-none"
          >
            {/* Shell only — full-bleed ScrollView so the indicator sits on the right edge. */}
            <View style={[styles.card, { maxHeight: maxCardHeight }, cardStyle]}>
              <ScrollView
                bounces={false}
                nestedScrollEnabled
                // Fabric: clipping parents reparent children during Modal lifecycle.
                removeClippedSubviews={false}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator
                style={{ maxHeight: maxCardHeight }}
                contentContainerStyle={[styles.cardScrollContent, bodyStyle]}
              >
                {children}
              </ScrollView>
            </View>
          </View>
        </View>
      </Modal>
    </OverlayPortal>
  );
}

const styles = StyleSheet.create({
  root: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.dialogBackdrop,
  },
  frame: {
    width: '100%',
    paddingHorizontal: EDGE_PAD,
  },
  card: {
    width: '100%',
    overflow: 'hidden',
    borderRadius: radii.card,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
  },
  cardScrollContent: {
    flexGrow: 0,
  },
});
