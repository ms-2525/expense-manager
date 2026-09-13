/**
 * When a sheet overlay may paint its chrome (backdrop + card together).
 *
 * Search Filters blurs + dismisses, then opens. Do not hold chrome for
 * stale `Keyboard.metrics()` (blank Modal, then snap). Also do not attach
 * Reanimated enter on the first Modal frame: Android opens the native window
 * a beat later, so the rise finishes off-screen and the card pops in.
 * Wait for Modal `onShow`, paint chrome at rest-hidden, then start the
 * shared-value rise on the card's first `onLayout` (after Yoga). Do not
 * attach Reanimated `entering` in the same commit as a heavy list body.
 *
 * Callers still blur before open so the keyboard is dropping, not covering
 * the card. Do not paint the backdrop first and the card later.
 */

import { useEffect, useState } from 'react';

import type { OverlayMotionVariant } from '@/ui/motion';
import { motionDuration } from '@/ui/motion/tokens';

export function imeHeightOpen(height: number | null | undefined): height is number {
  return height != null && Number.isFinite(height) && height > 0;
}

/**
 * Android back / backdrop while the IME is up: dismiss the keyboard only.
 * A second back (or backdrop tap) closes the overlay.
 */
export function overlayDismissesKeyboardFirst(
  keyboardHeight: number,
): boolean {
  return imeHeightOpen(keyboardHeight);
}

/** Sheets and dialogs both paint on the opening frame (IME is not a gate). */
export function sheetLayoutReadyOnOpen(
  _motionVariant: OverlayMotionVariant,
  _keyboardHeight: number | null | undefined,
): boolean {
  return true;
}

/**
 * Native Modal windows (Android/iOS) need `onShow` before enter is visible.
 * Web and Jest have no separate window — paint with the first Modal frame.
 */
export function overlayWaitsForNativeShow(
  os: string,
  nodeEnv: string | undefined,
): boolean {
  return os !== 'web' && nodeEnv !== 'test';
}

/**
 * How long to ignore IME-driven card resize after enter starts.
 * Same clock as sheet enter — a delayed Search autofocus IME must not
 * squash maxHeight mid-rise.
 */
export const OVERLAY_IME_RESIZE_LOCK_MS = motionDuration.sheet;

/**
 * Last-resort if Modal `onShow` never fires. Longer than a typical native
 * window open — not a substitute for `onShow`.
 */
export const OVERLAY_NATIVE_SHOW_FALLBACK_MS = 480;

/**
 * `enterStartedAtMs` is null until the card rise actually starts (after
 * native `onShow` + first layout, or the web/test skip). Ignore IME until
 * then, and for `lockMs` after.
 */
export function overlayIgnoresImeResize(
  enterStartedAtMs: number | null,
  nowMs: number,
  lockMs: number,
): boolean {
  if (enterStartedAtMs == null) return true;
  return nowMs - enterStartedAtMs < lockMs;
}

/**
 * Backdrop and card paint together so one sheet enter plays.
 * Native overlays also wait until the Modal window is on screen.
 *
 * `showContent` should stay true through exit when enter/exit use shared
 * values (keep chrome mounted so the reverse rise can paint). Pass
 * `mounted` from `useOverlayMount`, not `visible`.
 */
export function sheetOverlayChromeVisible(
  showContent: boolean,
  motionVariant: OverlayMotionVariant,
  sheetLayoutReady: boolean,
  nativeWindowShown: boolean,
): boolean {
  if (!showContent) return false;
  if (!nativeWindowShown) return false;
  if (motionVariant !== 'sheet') return true;
  return sheetLayoutReady;
}

/**
 * Start the rise only after the native window is up *and* Yoga has
 * measured the card. Attaching Reanimated `entering` in the same commit as
 * a heavy body (Analysis category/subcategory lists, Search Filters) lets
 * the 260ms clock finish during JS layout — pause, then snap.
 */
export function overlayShouldStartEnterMotion(gate: {
  nativeWindowShown: boolean;
  cardLaidOut: boolean;
  alreadyStarted: boolean;
}): boolean {
  if (gate.alreadyStarted) return false;
  return gate.nativeWindowShown && gate.cardLaidOut;
}

/**
 * Delayed-autofocus gate for single-field overlay popups (master Name,
 * Rename file, Add alias, Reversal amount). Focusing on mount fires the IME
 * inside the overlay's resize lock, so the card never shrinks and lands
 * behind the keyboard; waiting keeps the field unfocused until the user
 * taps (redundant tap). Ready flips after the native window + enter rise
 * are done, so the keyboard event lands outside the lock and the card
 * measures it. Resets when the popup closes so reopening gates again.
 *
 * Opt-in per popup on purpose: search sheets, multi-field forms, and wheel
 * pickers must NOT steal the keyboard — only popups whose field is the
 * whole content call this.
 */
export function useOverlayFieldReady(visible: boolean): boolean {
  const [fieldReady, setFieldReady] = useState(false);

  useEffect(() => {
    if (!visible) {
      setFieldReady(false);
      return;
    }
    const timer = setTimeout(
      () => setFieldReady(true),
      OVERLAY_NATIVE_SHOW_FALLBACK_MS,
    );
    return () => clearTimeout(timer);
  }, [visible]);

  return fieldReady;
}
