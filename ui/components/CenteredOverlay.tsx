/**
 * Full-screen dimmed modal shell: backdrop + card centered in free space.
 *
 * Motion: Reanimated entering/exiting (Modal animationType="none").
 * Shared-value timing did not paint inside Modal on Android — layout animations do.
 *
 * - `motionVariant="sheet"` (default): pickers, editors — tool overlay
 * - `motionVariant="dialog"`: delete confirms, notices — fade only
 */

import { type ReactNode, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import {
  Keyboard,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppPressable } from '@/ui/components/AppPressable';

import { overlayScrollMaxHeight } from '@/ui/components/overlayScrollMaxHeight';
import {
  imeHeightOpen,
  sheetImeHideFallbackMs,
  sheetLayoutReadyOnOpen,
  sheetOverlayChromeVisible,
} from '@/ui/components/overlaySheetReady';
import {
  overlayMotionPresets,
  useOverlayMount,
  type OverlayMotionVariant,
} from '@/ui/motion';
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
  /**
   * L/R gap from the phone edge to the overlay card.
   * Default `space[24]`; pass `layout.screenHorizontalPadding` (12) when the
   * sheet should align with Screen content width (e.g. transaction lists).
   */
  edgePaddingHorizontal?: number;
  /**
   * Sticky actions under the scroll body (Cancel · Delete · Save).
   * Kept outside ScrollView so master CTAs never lose hit-testing to the
   * full-screen backdrop dismiss layer or scroll gesture arena.
   */
  footer?: ReactNode;
  /** When false, backdrop taps do not dismiss (e.g. busy dialogs). */
  dismissOnBackdrop?: boolean;
  /**
   * `sheet` — pickers / editors (default).
   * `dialog` — blocking confirms & notices (fade only).
   */
  motionVariant?: OverlayMotionVariant;
};

export function CenteredOverlay({
  visible,
  onDismiss,
  children,
  cardStyle,
  bodyStyle,
  edgePaddingHorizontal = EDGE_PAD,
  footer,
  dismissOnBackdrop = true,
  motionVariant = 'sheet',
}: CenteredOverlayProps) {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  /**
   * Sheet chrome waits for the IME to drop so backdrop + card enter together.
   * Must be decided **before** the first committed paint: a useEffect flip
   * (ready → not ready → ready) mounts a heavy sheet, tears it down, then
   * remounts it — that is the 2–3s / missing-animation path on Expo dev.
   */
  const [sheetLayoutReady, setSheetLayoutReady] = useState(true);
  const [openVisible, setOpenVisible] = useState(visible);
  const { mounted, showContent } = useOverlayMount(visible);
  const motion = overlayMotionPresets(motionVariant);

  if (visible !== openVisible) {
    setOpenVisible(visible);
    if (visible && motionVariant === 'sheet') {
      setKeyboardHeight(0);
      setSheetLayoutReady(
        sheetLayoutReadyOnOpen(motionVariant, Keyboard.metrics()?.height),
      );
    } else {
      setKeyboardHeight(0);
      setSheetLayoutReady(true);
    }
  }

  useLayoutEffect(() => {
    if (!visible || motionVariant !== 'sheet') return;
    Keyboard.dismiss();
  }, [visible, motionVariant]);

  useEffect(() => {
    if (!visible) {
      return;
    }

    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const markSheetReady = () => {
      setSheetLayoutReady(true);
      setKeyboardHeight(0);
    };

    const imeWasOpen =
      motionVariant === 'sheet' && imeHeightOpen(Keyboard.metrics()?.height);
    const fallbackMs = sheetImeHideFallbackMs(imeWasOpen);
    const readyFallback =
      fallbackMs != null
        ? setTimeout(() => {
            markSheetReady();
          }, fallbackMs)
        : null;

    const onShow = Keyboard.addListener(showEvent, (e) => {
      const h = e.endCoordinates?.height;
      if (imeHeightOpen(h)) {
        setKeyboardHeight(h);
      }
    });
    const onHide = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
      if (motionVariant === 'sheet') {
        markSheetReady();
      }
    });

    return () => {
      if (readyFallback != null) clearTimeout(readyFallback);
      onShow.remove();
      onHide.remove();
    };
  }, [visible, motionVariant]);

  const topPad = insets.top + EDGE_PAD;
  const bottomPad =
    keyboardHeight > 0
      ? keyboardHeight + EDGE_PAD
      : insets.bottom + EDGE_PAD;

  const maxCardHeight = useMemo(
    () => Math.max(windowHeight - topPad - bottomPad, 120),
    [windowHeight, topPad, bottomPad],
  );
  const hasFooter = footer != null;
  const scrollMaxHeight = overlayScrollMaxHeight(maxCardHeight, hasFooter);

  const showChrome = sheetOverlayChromeVisible(
    showContent,
    motionVariant,
    sheetLayoutReady,
  );

  if (!mounted) {
    return null;
  }

  return (
    <OverlayPortal>
      <Modal
        visible
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={onDismiss}
      >
        {/*
          RN Modal opens a separate native window — GH Pressable (dialog CTAs,
          backdrop dismiss) needs its own root inside Modal or taps feel dead.
        */}
        <GestureHandlerRootView style={styles.ghRoot}>
          <View
            collapsable={false}
            style={[
              styles.root,
              {
                width: windowWidth,
                height: windowHeight,
                paddingTop: topPad,
                paddingBottom: bottomPad,
              },
            ]}
            accessibilityViewIsModal
          >
            {showChrome ? (
              <>
                <Animated.View
                  style={[styles.backdrop, StyleSheet.absoluteFill]}
                  entering={motion.backdropEntering}
                  exiting={motion.backdropExiting}
                  pointerEvents="none"
                />
                {/*
                  Backdrop dismiss under the card. Card is elevated + pointerEvents
                  auto so Cancel/Save/Delete (and other modal CTAs) always win the
                  hit test over this full-screen layer on Android Fabric.
                */}
                <AppPressable
                  cancelOnMove={false}
                  style={StyleSheet.absoluteFill}
                  onPress={dismissOnBackdrop ? onDismiss : undefined}
                  accessibilityRole="button"
                  accessibilityLabel="Dismiss"
                />
                <Animated.View
                  style={[
                    styles.frame,
                    {
                      maxHeight: maxCardHeight,
                      paddingHorizontal: edgePaddingHorizontal,
                    },
                  ]}
                  entering={motion.contentEntering}
                  exiting={motion.contentExiting}
                  pointerEvents="box-none"
                >
                  <View
                    pointerEvents="auto"
                    collapsable={false}
                    style={[
                      styles.card,
                      { maxHeight: maxCardHeight },
                      cardStyle,
                    ]}
                  >
                    {/*
                      Cap via wrapper, not ScrollView.style — Android treats
                      ScrollView maxHeight as layout height and stretches body.
                    */}
                    <View
                      collapsable={false}
                      style={[
                        styles.scrollSlot,
                        { maxHeight: scrollMaxHeight },
                      ]}
                    >
                      <ScrollView
                        bounces={false}
                        nestedScrollEnabled
                        removeClippedSubviews={false}
                        keyboardShouldPersistTaps="always"
                        showsVerticalScrollIndicator
                        style={styles.scrollView}
                        contentContainerStyle={[
                          styles.cardScrollContent,
                          bodyStyle,
                        ]}
                      >
                        {children}
                      </ScrollView>
                    </View>
                    {hasFooter ? (
                      <View
                        collapsable={false}
                        pointerEvents="auto"
                        style={styles.footerSlot}
                      >
                        {footer}
                      </View>
                    ) : null}
                  </View>
                </Animated.View>
              </>
            ) : null}
          </View>
        </GestureHandlerRootView>
      </Modal>
    </OverlayPortal>
  );
}

const styles = StyleSheet.create({
  ghRoot: {
    flex: 1,
  },
  root: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  backdrop: {
    backgroundColor: colors.dialogBackdrop,
  },
  frame: {
    width: '100%',
    // paddingHorizontal set inline via edgePaddingHorizontal (default EDGE_PAD).
    // Above the absoluteFill dismiss Pressable (sibling drawn earlier).
    zIndex: 2,
    ...Platform.select({
      android: { elevation: 24 },
      default: {},
    }),
  },
  card: {
    width: '100%',
    overflow: 'hidden',
    borderRadius: radii.card,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
  },
  /**
   * Shrink-wrap to content; flexShrink yields to sticky footer under card maxHeight.
   */
  scrollSlot: {
    width: '100%',
    flexGrow: 0,
    flexShrink: 1,
  },
  scrollView: {
    flexGrow: 0,
  },
  footerSlot: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.strokeStrong,
    backgroundColor: colors.surface,
  },
  cardScrollContent: {
    flexGrow: 0,
  },
});
