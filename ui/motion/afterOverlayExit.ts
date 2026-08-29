/**
 * Sequence work after a sheet/dialog exit finishes.
 *
 * Opening a second CenteredOverlay while the first is still exiting stacks two
 * full-screen Modals + layout animations and feels choppy (category → subcategory).
 */

import { overlayExitDuration } from '@/ui/motion/tokens';

/**
 * Run `next` after the shared overlay exit window.
 * Returns a cancel function (clear on unmount / superseding open).
 */
export function afterOverlayExit(next: () => void): () => void {
  const id = setTimeout(next, overlayExitDuration);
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
