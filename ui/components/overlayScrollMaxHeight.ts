/**
 * Max height for the scroll body inside {@link CenteredOverlay}.
 * Sticky footers sit outside ScrollView — without this reserve, Android Yoga
 * expands the scroll slot toward the card maxHeight and dialog details stretch.
 *
 * Reserve ≈ BUTTON_HEIGHT 48 + action pad 12+14 + hairline.
 */

export const OVERLAY_FOOTER_SLOT_RESERVE = 80;

const SCROLL_MIN = 80;

export function overlayScrollMaxHeight(
  maxCardHeight: number,
  hasFooter: boolean,
): number {
  if (!hasFooter) return maxCardHeight;
  return Math.max(maxCardHeight - OVERLAY_FOOTER_SLOT_RESERVE, SCROLL_MIN);
}
