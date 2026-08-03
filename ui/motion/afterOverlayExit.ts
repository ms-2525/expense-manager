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
