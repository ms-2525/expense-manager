/**
 * App-wide soft-keyboard scroll (PRD / design-app).
 * Thin defaults on `react-native-keyboard-aware-scroll-view` — do not reimplement
 * measure/lift logic; tune library props here if needed.
 *
 * Android + Expo `softwareKeyboardLayoutMode: "resize"` (adjustResize):
 * The library's Android path *assumes adjustPan* — it only scrolls a small
 * "extra" amount after the system has already raised the focused field above
 * the keyboard. With resize the window shrinks but the field is **not** raised,
 * so bottom fields (e.g. transaction Remarks) scroll a little and stay under
 * the keyboard. We turn off that path and call `scrollToFocusedInput` after
 * the keyboard is shown so native scroll-to-keyboard runs with full offset.
 *
 * Only acts when the focused input is a descendant of this scroll view so
 * portaled overlays (CenteredOverlay search/type fields) do not fight the form.
 *
 * Fabric: never nest `Modal` under this scroll (use OverlayPortal via
 * CenteredOverlay / AmountCalculator). removeClippedSubviews is forced off —
 * ReactClippingViewManager reparent races were the addViewAt crash.
 */

import { useEffect, useRef } from 'react';
import {
  findNodeHandle,
  Keyboard,
  Platform,
  TextInput,
  UIManager,
} from 'react-native';
import {
  KeyboardAwareScrollView,
  type KeyboardAwareScrollViewProps,
} from 'react-native-keyboard-aware-scroll-view';

export type KeyboardAwareScrollProps = KeyboardAwareScrollViewProps;

/** Library default; kept explicit so Android focus offset matches the iOS path. */
const DEFAULT_EXTRA_HEIGHT = 75;

type ScrollResponderLike = {
  getInnerViewNode?: () => number | null | undefined;
};

/**
 * Scroll view that keeps the focused field above the soft keyboard.
 * Android is opt-in on the library — we enable it here for the whole app.
 */
export function KeyboardAwareScroll({
  enableOnAndroid = true,
  // See file header: library Android auto-scroll is wrong under adjustResize.
  enableAutomaticScroll = Platform.OS !== 'android',
  keyboardShouldPersistTaps = 'handled',
  showsVerticalScrollIndicator = false,
  bounces = false,
  extraScrollHeight = 24,
  extraHeight = DEFAULT_EXTRA_HEIGHT,
  keyboardOpeningTime = 0,
  // Caller may pass removeClippedSubviews; we always win with false after ...rest.
  removeClippedSubviews: _ignoredRemoveClipped,
  ...rest
}: KeyboardAwareScrollProps) {
  const scrollRef = useRef<KeyboardAwareScrollView>(null);
  const extraScrollHeightRef = useRef(extraScrollHeight);
  const extraHeightRef = useRef(extraHeight);
  extraScrollHeightRef.current = extraScrollHeight;
  extraHeightRef.current = extraHeight;

  useEffect(() => {
    if (Platform.OS !== 'android' || !enableOnAndroid) {
      return;
    }

    const scrollFocusedIntoView = () => {
      const input = TextInput.State.currentlyFocusedInput?.();
      if (input == null) return;
      // currentlyFocusedInput() is a host instance; RN's findNodeHandle typings lag Fabric.
      const node = findNodeHandle(input as never);
      if (node == null) return;

      const responder = scrollRef.current?.getScrollResponder?.() as
        | ScrollResponderLike
        | undefined
        | null;
      const inner = responder?.getInnerViewNode?.();
      if (inner == null) {
        // Responder not ready; still try native scroll-to-keyboard.
        runScrollToFocused(node);
        return;
      }

      // Same guard as the library: ignore focused inputs in portaled Modals.
      // viewIsDescendantOf exists at runtime; typings omit it on UIManagerStatic.
      const ui = UIManager as typeof UIManager & {
        viewIsDescendantOf?: (
          reactTag: number,
          ancestorReactTag: number,
          callback: (isAncestor: boolean) => void,
        ) => void;
      };
      if (ui.viewIsDescendantOf) {
        ui.viewIsDescendantOf(node, inner, (isAncestor) => {
          if (isAncestor) runScrollToFocused(node);
        });
      } else {
        runScrollToFocused(node);
      }
    };

    const runScrollToFocused = (node: number) => {
      const offset =
        (extraHeightRef.current ?? DEFAULT_EXTRA_HEIGHT) +
        (extraScrollHeightRef.current ?? 0);
      scrollRef.current?.scrollToFocusedInput(node, offset, 0);
    };

    const sub = Keyboard.addListener('keyboardDidShow', () => {
      // Two frames: window resize, then form + sticky footer reflow.
      requestAnimationFrame(() => {
        requestAnimationFrame(scrollFocusedIntoView);
      });
    });

    return () => sub.remove();
  }, [enableOnAndroid]);

  return (
    <KeyboardAwareScrollView
      ref={scrollRef}
      enableOnAndroid={enableOnAndroid}
      enableAutomaticScroll={enableAutomaticScroll}
      keyboardShouldPersistTaps={keyboardShouldPersistTaps}
      showsVerticalScrollIndicator={showsVerticalScrollIndicator}
      bounces={bounces}
      extraScrollHeight={extraScrollHeight}
      extraHeight={extraHeight}
      keyboardOpeningTime={keyboardOpeningTime}
      {...rest}
      removeClippedSubviews={false}
    />
  );
}
