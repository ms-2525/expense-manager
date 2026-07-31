/**
 * App-wide soft-keyboard scroll (PRD / design-app).
 * Thin defaults on `react-native-keyboard-aware-scroll-view` — do not reimplement
 * measure/lift logic; tune library props here if needed.
 *
 * Fabric: never nest `Modal` under this scroll (use OverlayPortal via
 * CenteredOverlay / AmountCalculator). removeClippedSubviews is forced off —
 * ReactClippingViewManager reparent races were the addViewAt crash.
 */

import {
  KeyboardAwareScrollView,
  type KeyboardAwareScrollViewProps,
} from 'react-native-keyboard-aware-scroll-view';

export type KeyboardAwareScrollProps = KeyboardAwareScrollViewProps;

/**
 * Scroll view that keeps the focused field above the soft keyboard.
 * Android is opt-in on the library — we enable it here for the whole app.
 */
export function KeyboardAwareScroll({
  enableOnAndroid = true,
  enableAutomaticScroll = true,
  keyboardShouldPersistTaps = 'handled',
  showsVerticalScrollIndicator = false,
  bounces = false,
  extraScrollHeight = 24,
  keyboardOpeningTime = 0,
  // Caller may pass removeClippedSubviews; we always win with false after ...rest.
  removeClippedSubviews: _ignoredRemoveClipped,
  ...rest
}: KeyboardAwareScrollProps) {
  return (
    <KeyboardAwareScrollView
      enableOnAndroid={enableOnAndroid}
      enableAutomaticScroll={enableAutomaticScroll}
      keyboardShouldPersistTaps={keyboardShouldPersistTaps}
      showsVerticalScrollIndicator={showsVerticalScrollIndicator}
      bounces={bounces}
      extraScrollHeight={extraScrollHeight}
      keyboardOpeningTime={keyboardOpeningTime}
      {...rest}
      removeClippedSubviews={false}
    />
  );
}
