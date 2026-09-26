/**
 * Sequence work after a sheet/dialog exit finishes.
 *
 * Opening a second CenteredOverlay while the first is still exiting stacks two
 * full-screen Modals + layout animations and feels choppy (category → subcategory).
 */

import { motionDuration, overlayExitDuration } from '@/ui/motion/tokens';

/**
 * Overlay unmount uses {@link overlayExitDuration}. Focusing a host TextInput
 * on that same tick still hits the closing Modal window — Android will not
 * show the IME. Wait one extra fade so the Activity has the window back.
 * That wait is still one `focus()` call. Android often drops it, then ignores
 * later focus calls. Remarks uses `focusHostTextInput` to retry until the
 * keyboard shows.
 */
export const overlayHostImeFocusDelay =
  overlayExitDuration + motionDuration.fade;

/**
 * Run `next` after the shared overlay exit window.
 * Returns a cancel function (clear on unmount / superseding open).
 */
export function afterOverlayExit(next: () => void): () => void {
  const id = setTimeout(next, overlayExitDuration);
  return () => clearTimeout(id);
}

/**
 * Run `next` after overlay exit plus the host IME handoff.
 * Use when focusing a field on the screen behind a closing Modal.
 * Opening another overlay still uses {@link afterOverlayExit}.
 */
export function afterHostImeFocus(next: () => void): () => void {
  const id = setTimeout(next, overlayHostImeFocusDelay);
  return () => clearTimeout(id);
}

/**
 * Close overlay A, then open overlay B. If A is still showing, wait for the
 * shared exit clock (same as category → subcategory on Add transaction).
 * Nested pickers on an already-open editor are not a replace — pass false.
 */
export function afterOverlayReplace(
  replacing: boolean,
  next: () => void,
): () => void {
  if (!replacing) {
    next();
    return () => {};
  }
  return afterOverlayExit(next);
}
