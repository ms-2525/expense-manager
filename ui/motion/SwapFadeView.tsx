/**
 * Replay a quick fade when same-depth content changes in place (scope / period
 * / filter swaps) without remounting stateful children or losing scroll.
 * First paint stays at rest; only later `swapKey` changes fade.
 */

import { type ReactNode, useLayoutEffect, useRef } from 'react';
import { type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { motionDuration, motionEasing } from '@/ui/motion/tokens';

export function useSwapFadeStyle(
  swapKey: string | number | null | undefined,
  enabled = true,
) {
  const reducedMotion = useReducedMotion();
  const opacity = useSharedValue(1);
  const firstRef = useRef(true);
  const prevKeyRef = useRef(swapKey);

  useLayoutEffect(() => {
    if (firstRef.current) {
      firstRef.current = false;
      prevKeyRef.current = swapKey;
      return;
    }
    if (swapKey === prevKeyRef.current) return;
    prevKeyRef.current = swapKey;
    if (!enabled || reducedMotion) {
      opacity.value = 1;
      return;
    }
    opacity.value = 0;
    opacity.value = withTiming(1, {
      duration: motionDuration.fade,
      easing: motionEasing.enter,
    });
  }, [swapKey, enabled, reducedMotion, opacity]);

  return useAnimatedStyle(() => ({ opacity: opacity.value }));
}

type SwapFadeViewProps = {
  swapKey: string | number | null | undefined;
  enabled?: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

export function SwapFadeView({
  swapKey,
  enabled = true,
  style,
  children,
}: SwapFadeViewProps) {
  const fadeStyle = useSwapFadeStyle(swapKey, enabled);
  return (
    <Animated.View style={[style, fadeStyle]}>{children}</Animated.View>
  );
}
