/**
 * Shared “swipe cancels tap” threshold for AppPressable.
 * Finger movement beyond this (any direction) is treated as scroll/swipe, not a press.
 */
export const PRESS_MOVE_CANCEL_PX = 10;

/** True when the touch has moved far enough that onPress should not fire. */
export function movementExceedsPressCancel(
  startX: number,
  startY: number,
  x: number,
  y: number,
  thresholdPx: number = PRESS_MOVE_CANCEL_PX,
): boolean {
  return (
    Math.abs(x - startX) > thresholdPx || Math.abs(y - startY) > thresholdPx
  );
}
