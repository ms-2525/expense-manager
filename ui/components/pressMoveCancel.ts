/**
 * Shared “swipe cancels tap” threshold for AppPressable (list rows / scroll).
 * Finger movement beyond this is treated as scroll/swipe, not a press.
 * Form CTAs must use `cancelOnMove={false}`.
 */
export const PRESS_MOVE_CANCEL_PX = 18;

/**
 * `Sortable.Touchable` failDistance — library default (10) drops normal thumb taps.
 * Same value as {@link PRESS_MOVE_CANCEL_PX} so sortable rows match AppPressable.
 */
export const SORTABLE_TAP_FAIL_DISTANCE = PRESS_MOVE_CANCEL_PX;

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
