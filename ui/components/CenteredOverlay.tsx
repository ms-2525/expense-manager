/**
 * Full-screen dimmed modal shell: backdrop + card centered in free space.
 *
 * Motion: shared-value timing (Modal animationType="none"). Layout `entering`
 * started its clock in the same commit as a heavy body (40 ledger rows) and
 * finished while Yoga was still measuring — pause, then snap. Start the
 * rise after Modal `onShow` *and* the card's first `onLayout`.
 *
 * - `motionVariant="sheet"` (default): pickers, editors — tool overlay
 * - `motionVariant="dialog"`: delete confirms, notices — fade only
 */

import {
  type ReactNode,
  type Ref,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Keyboard,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppPressable } from '@/ui/components/AppPressable';

import { OverlayContentReadyProvider } from '@/ui/components/overlayContentReady';
import { overlayScrollMaxHeight } from '@/ui/components/overlayScrollMaxHeight';
import {
  imeHeightOpen,
  overlayDismissesKeyboardFirst,
  overlayIgnoresImeResize,
  overlayShouldStartEnterMotion,
  overlayWaitsForNativeShow,
  OVERLAY_IME_RESIZE_LOCK_MS,
  OVERLAY_NATIVE_SHOW_FALLBACK_MS,
  sheetLayoutReadyOnOpen,
  sheetOverlayChromeVisible,
} from '@/ui/components/overlaySheetReady';
import {
  motionDistance,
  motionDuration,
  motionEasing,
  overlayExitDuration,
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
  /**
   * Body ScrollView ref — Search Filters jump-to-section.
   * Do not invent a second overlay scroller.
   */
  scrollRef?: Ref<ScrollView>;
  /** Transaction popup Back-restore — do not invent a second overlay scroller. */
  onScroll?: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
  onContentSizeChange?: (width: number, height: number) => void;
  /** When false, backdrop taps do not dismiss (e.g. busy dialogs). */
  dismissOnBackdrop?: boolean;
  /**
   * Single-field popups: keep an already-open keyboard instead of hiding it
   * while the sheet enters (the autofocus field takes over the same IME).
   */
  keepKeyboardOnOpen?: boolean;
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
  keepKeyboardOnOpen = false,
  motionVariant = 'sheet',
  scrollRef,
  onScroll,
  onContentSizeChange,
}: CenteredOverlayProps) {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  /**
   * Do not wait on stale Keyboard.metrics() — Search Filters dismissed
   * already; holding chrome was the blank-then-snap path.
   */
  const [sheetLayoutReady, setSheetLayoutReady] = useState(true);
  const waitForNativeShow = overlayWaitsForNativeShow(
    Platform.OS,
    process.env.NODE_ENV,
  );
  const [nativeWindowShown, setNativeWindowShown] = useState(
    () => !waitForNativeShow,
  );
  const [openVisible, setOpenVisible] = useState(visible);
  const enterStartedAtRef = useRef<number | null>(null);
  const enterResetPendingRef = useRef(false);
  const enterReadyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const pendingImeHeightRef = useRef<number | null>(null);
  const [contentReady, setContentReady] = useState(() => !waitForNativeShow);
  const enterProgress = useSharedValue(waitForNativeShow ? 0 : 1);
  const { mounted } = useOverlayMount(visible);
  const travelPx = motionVariant === 'sheet' ? motionDistance.card : 0;
  const travelSv = useSharedValue(travelPx);
  const enterDurationMs =
    motionVariant === 'sheet' ? motionDuration.sheet : motionDuration.fade;

  const backdropMotionStyle = useAnimatedStyle(() => ({
    opacity: enterProgress.value,
  }));
  const cardMotionStyle = useAnimatedStyle(() => ({
    opacity: enterProgress.value,
    transform: [{ translateY: (1 - enterProgress.value) * travelSv.value }],
  }));

  if (visible !== openVisible) {
    setOpenVisible(visible);
    const metricsHeight = Keyboard.metrics()?.height;
    setKeyboardHeight(
      visible && keepKeyboardOnOpen && imeHeightOpen(metricsHeight)
        ? metricsHeight
        : 0,
    );
    if (visible) {
      setSheetLayoutReady(
        sheetLayoutReadyOnOpen(motionVariant, Keyboard.metrics()?.height),
      );
      setNativeWindowShown(!waitForNativeShow);
      setContentReady(!waitForNativeShow);
      pendingImeHeightRef.current = null;
      // Reanimated forbids shared-value writes during render — the layout
      // effect below applies the reset before paint, before the card's first
      // onLayout. `startEnterMotion` waits while this flag is set.
      enterResetPendingRef.current = true;
      enterStartedAtRef.current = waitForNativeShow ? null : Date.now();
    } else {
      setSheetLayoutReady(true);
      // Keep nativeWindowShown so chrome stays mounted for the reverse rise.
    }
  }

  useLayoutEffect(() => {
    if (!enterResetPendingRef.current) return;
    enterResetPendingRef.current = false;
    enterProgress.value = waitForNativeShow ? 0 : 1;
  }, [visible, waitForNativeShow, enterProgress]);

  useLayoutEffect(() => {
    if (!visible || motionVariant !== 'sheet' || keepKeyboardOnOpen) return;
    Keyboard.dismiss();
  }, [visible, motionVariant, keepKeyboardOnOpen]);

  useLayoutEffect(() => {
    if (visible || !mounted) return;
    enterProgress.value = withTiming(0, {
      duration: overlayExitDuration,
      easing: motionEasing.exit,
    });
  }, [visible, mounted, enterProgress]);

  useEffect(() => {
    if (!visible || !waitForNativeShow || nativeWindowShown) return;
    const fallback = setTimeout(() => {
      setNativeWindowShown(true);
    }, OVERLAY_NATIVE_SHOW_FALLBACK_MS);
    return () => clearTimeout(fallback);
  }, [visible, waitForNativeShow, nativeWindowShown]);

  useEffect(() => {
    if (!visible) {
      enterStartedAtRef.current = null;
      pendingImeHeightRef.current = null;
      if (enterReadyTimerRef.current != null) {
        clearTimeout(enterReadyTimerRef.current);
        enterReadyTimerRef.current = null;
      }
      return;
    }

    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const onImeShow = Keyboard.addListener(showEvent, (e) => {
      const h = e.endCoordinates?.height;
      if (!imeHeightOpen(h)) return;
      pendingImeHeightRef.current = h;
      if (
        overlayIgnoresImeResize(
          enterStartedAtRef.current,
          Date.now(),
          OVERLAY_IME_RESIZE_LOCK_MS,
        )
      ) {
        return;
      }
      pendingImeHeightRef.current = null;
      setKeyboardHeight(h);
    });
    const onImeHide = Keyboard.addListener(hideEvent, () => {
      pendingImeHeightRef.current = null;
      setKeyboardHeight(0);
      if (motionVariant === 'sheet') {
        setSheetLayoutReady(true);
      }
    });

    return () => {
      onImeShow.remove();
      onImeHide.remove();
      if (enterReadyTimerRef.current != null) {
        clearTimeout(enterReadyTimerRef.current);
        enterReadyTimerRef.current = null;
      }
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
    mounted,
    motionVariant,
    sheetLayoutReady,
    nativeWindowShown,
  );

  function handleDismissRequest() {
    if (overlayDismissesKeyboardFirst(keyboardHeight)) {
      Keyboard.dismiss();
      return;
    }
    onDismiss();
  }

  const settleContent = () => {
    enterReadyTimerRef.current = null;
    setContentReady(true);
    const metricsHeight = Keyboard.metrics()?.height;
    const pendingHeight = pendingImeHeightRef.current;
    pendingImeHeightRef.current = null;
    if (imeHeightOpen(metricsHeight)) setKeyboardHeight(metricsHeight);
    else if (imeHeightOpen(pendingHeight)) setKeyboardHeight(pendingHeight);
  };

  const startEnterMotion = () => {
    if (!visible) return;
    // Never start before the open-reset layout effect lands (that write would
    // overwrite `withTiming(1)` and leave the card at 0).
    if (enterResetPendingRef.current) return;
    if (
      !overlayShouldStartEnterMotion({
        nativeWindowShown: true,
        cardLaidOut: true,
        alreadyStarted: enterStartedAtRef.current != null,
      })
    ) {
      return;
    }
    enterStartedAtRef.current = Date.now();
    enterProgress.value = withTiming(1, {
      duration: enterDurationMs,
      easing: motionEasing.enter,
    });
    if (enterReadyTimerRef.current != null) {
      clearTimeout(enterReadyTimerRef.current);
    }
    enterReadyTimerRef.current = setTimeout(settleContent, enterDurationMs);
  };

  useEffect(() => {
    if (!visible || !showChrome || !waitForNativeShow) return;
    const fallback = setTimeout(() => {
      startEnterMotion();
    }, OVERLAY_NATIVE_SHOW_FALLBACK_MS);
    return () => clearTimeout(fallback);
  }, [showChrome, waitForNativeShow, visible, enterDurationMs, enterProgress]);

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
        onShow={() => {
          setNativeWindowShown(true);
        }}
        onRequestClose={handleDismissRequest}
      >
        {/*
          RN Modal opens a separate native window — GH Pressable (dialog CTAs,
          backdrop dismiss) needs its own root inside Modal or taps feel dead.
        */}
        <GestureHandlerRootView style={styles.ghRoot}>
          <OverlayContentReadyProvider value={visible && contentReady}>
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
                  style={[
                    styles.backdrop,
                    StyleSheet.absoluteFill,
                    backdropMotionStyle,
                  ]}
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
                  onPress={dismissOnBackdrop ? handleDismissRequest : undefined}
                  accessibilityRole="button"
                  accessibilityLabel="Dismiss"
                />
                <Animated.View
                  collapsable={false}
                  style={[
                    styles.frame,
                    cardMotionStyle,
                    {
                      maxHeight: maxCardHeight,
                      paddingHorizontal: edgePaddingHorizontal,
                    },
                  ]}
                  onLayout={startEnterMotion}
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
                        ref={scrollRef}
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
                        onScroll={onScroll}
                        scrollEventThrottle={16}
                        onContentSizeChange={onContentSizeChange}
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
          </OverlayContentReadyProvider>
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
