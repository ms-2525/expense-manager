/**
 * Full-screen native Modal fade (PIN lock, attachment viewer, landscape
 * calendar). `animationType="none"` windows open a beat after the first JS
 * frame, so Reanimated `entering` on a fresh Modal can finish off-screen and
 * snap. Start the opacity clock on `onShow` instead (with a safety fallback),
 * and fade out when `visible` turns false while `useOverlayMount` holds the
 * Modal mounted.
 */

import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { motionDuration, motionEasing, overlayExitDuration } from '@/ui/motion/tokens';

/** Last resort if Modal `onShow` never fires (same window as overlay sheets). */
const MODAL_SHOW_FALLBACK_MS = 480;

export function modalWaitsForShow(os: string, nodeEnv: string | undefined) {
  return os !== 'web' && nodeEnv !== 'test';
}

export function useModalShowFade(visible: boolean) {
  const waitForShow = modalWaitsForShow(Platform.OS, process.env.NODE_ENV);
  const [showReady, setShowReady] = useState(() => !waitForShow);
  const reducedMotion = useReducedMotion();
  const opacity = useSharedValue(waitForShow ? 0 : 1);

  const onShow = useCallback(() => {
    setShowReady(true);
  }, []);

  useEffect(() => {
    if (!visible || showReady || !waitForShow) return;
    const fallback = setTimeout(() => setShowReady(true), MODAL_SHOW_FALLBACK_MS);
    return () => clearTimeout(fallback);
  }, [visible, showReady, waitForShow]);

  // A fresh Modal gets a fresh `onShow`; only reset once the exit hold is over
  // so a quick close→open reuses the still-mounted native window.
  useEffect(() => {
    if (!waitForShow || visible) return;
    const reset = setTimeout(() => setShowReady(false), overlayExitDuration);
    return () => clearTimeout(reset);
  }, [visible, waitForShow]);

  useEffect(() => {
    if (!visible) {
      opacity.value = reducedMotion
        ? 0
        : withTiming(0, {
            duration: motionDuration.fade,
            easing: motionEasing.exit,
          });
      return;
    }
    if (!showReady) return;
    if (reducedMotion) {
      opacity.value = 1;
      return;
    }
    opacity.value = withTiming(1, {
      duration: motionDuration.fade,
      easing: motionEasing.enter,
    });
  }, [visible, showReady, reducedMotion, opacity]);

  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return {
    onShow: waitForShow ? onShow : undefined,
    animatedStyle,
  };
}
