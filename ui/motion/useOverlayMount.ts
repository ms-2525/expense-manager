import { useLayoutEffect, useRef, useState } from 'react';

import { overlayExitDuration } from '@/ui/motion/tokens';

/**
 * Keeps overlay shells mounted through exit animations.
 * `showContent` mirrors `visible`; when false, children unmount and run `exiting`.
 * Modal unmount is delayed on the JS thread (no runOnJS from layout callbacks).
 */
export function useOverlayMount(visible: boolean) {
  const [mounted, setMounted] = useState(visible);
  const exitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Open on this render so OverlayPortal/Modal commit together — waiting for
  // useLayoutEffect left a blank frame before the native window even opened.
  if (visible && !mounted) {
    setMounted(true);
  }

  useLayoutEffect(() => {
    if (exitTimerRef.current != null) {
      clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }

    if (visible) {
      setMounted(true);
      return;
    }

    if (!mounted) return;

    exitTimerRef.current = setTimeout(() => {
      setMounted(false);
      exitTimerRef.current = null;
    }, overlayExitDuration);

    return () => {
      if (exitTimerRef.current != null) {
        clearTimeout(exitTimerRef.current);
        exitTimerRef.current = null;
      }
    };
  }, [visible, mounted]);

  return {
    mounted,
    showContent: visible,
  };
}
