/**
 * When a sheet overlay may paint its card.
 *
 * Search (and other forms) often have the IME up. If the card mounts, then
 * hides while the keyboard drops, then remounts, a heavy sheet (filters)
 * pays first-paint twice and the enter animation never plays.
 */

import type { OverlayMotionVariant } from '@/ui/motion';

export function imeHeightOpen(height: number | null | undefined): height is number {
  return height != null && Number.isFinite(height) && height > 0;
}

/** False only for sheets while the IME still reports a height. */
export function sheetLayoutReadyOnOpen(
  motionVariant: OverlayMotionVariant,
  keyboardHeight: number | null | undefined,
): boolean {
  if (motionVariant !== 'sheet') return true;
  return !imeHeightOpen(keyboardHeight);
}
