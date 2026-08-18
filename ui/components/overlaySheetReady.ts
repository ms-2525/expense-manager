/**
 * When a sheet overlay may paint its chrome (backdrop + card together).
 *
 * Search (and other forms) often have the IME up. If the card mounts, then
 * hides while the keyboard drops, then remounts, a heavy sheet (filters)
 * pays first-paint twice and the enter animation never plays.
 *
 * If the IME is still up, wait for hide (or the sheet-duration fallback).
 * A shorter fallback starts the enter while the keyboard is sliding — choppy.
 * Do not paint the backdrop first and the card later — that splits the preset.
 */

import type { OverlayMotionVariant } from '@/ui/motion';
import { motionDuration } from '@/ui/motion/tokens';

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

/**
 * How long to wait for IME hide if the hide event is missed.
 * Same clock as sheet enter — not a shorter “guess”.
 */
export const SHEET_IME_HIDE_FALLBACK_MS = motionDuration.sheet;

/** `null` = IME already gone; do not start a fallback timer. */
export function sheetImeHideFallbackMs(imeWasOpen: boolean): number | null {
  return imeWasOpen ? SHEET_IME_HIDE_FALLBACK_MS : null;
}

/**
 * Backdrop and card paint together so one sheet enter plays.
 * Dialogs never wait on IME.
 */
export function sheetOverlayChromeVisible(
  showContent: boolean,
  motionVariant: OverlayMotionVariant,
  sheetLayoutReady: boolean,
): boolean {
  if (!showContent) return false;
  if (motionVariant !== 'sheet') return true;
  return sheetLayoutReady;
}
