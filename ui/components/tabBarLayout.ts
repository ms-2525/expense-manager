import { Platform, StatusBar } from 'react-native';
import { initialWindowMetrics } from 'react-native-safe-area-context';

import { layout } from '@/ui/theme/tokens';

/** Pill face height — shared by tab bar chrome and scroll clearance math. */
export const FLOATING_TAB_BAR_HEIGHT = 50;

export const TAB_BAR_SCROLL_AIR = layout.screenBottomPadding;

const ANDROID_MIN_BOTTOM_LIFT = 10;
const IOS_MIN_BOTTOM_LIFT = 8;

/**
 * Best-known bottom safe inset on the first frame.
 * `useSafeAreaInsets()` can report 0 briefly; `initialWindowMetrics` is set at launch.
 */
export function resolvedBottomSafeInset(runtimeBottom: number): number {
  const initialBottom = initialWindowMetrics?.insets.bottom ?? 0;
  return Math.max(runtimeBottom, initialBottom);
}

/**
 * Best-known top safe inset on the first frame.
 * Same 0→status-bar flicker as bottom: content paints too high, then jumps down.
 * Floor with launch metrics and Android `StatusBar.currentHeight`.
 */
export function resolvedTopSafeInset(runtimeTop: number): number {
  const initialTop = initialWindowMetrics?.insets.top ?? 0;
  const statusBar =
    Platform.OS === 'android' ? (StatusBar.currentHeight ?? 0) : 0;
  return Math.max(runtimeTop, initialTop, statusBar);
}

export function tabBarBottomLift(bottomInset: number): number {
  const minLift =
    Platform.OS === 'android' ? ANDROID_MIN_BOTTOM_LIFT : IOS_MIN_BOTTOM_LIFT;
  return Math.max(bottomInset - layout.extraBottomPadding, minLift);
}

/** Scroll `paddingBottom` so the last row clears the floating tab pills. */
export function tabBarScrollPadding(bottomInset: number): number {
  return (
    FLOATING_TAB_BAR_HEIGHT + TAB_BAR_SCROLL_AIR + tabBarBottomLift(bottomInset)
  );
}
