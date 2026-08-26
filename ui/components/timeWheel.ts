/**
 * Pure math for TimeField hour/minute wheels.
 * Used from Reanimated worklets — keep each export a `'worklet'`.
 *
 * Do not default `rowHeight` to imported `TIME_WHEEL_ROW`. Worklet default
 * args are evaluated on the UI runtime and cannot see JS-module imports
 * (`Property 'TIME_WHEEL_ROW' doesn't exist`). Callers pass the pixel height.
 */

/** Coast rate for a fling — slightly quicker than Reanimated’s 0.998 default. */
export const TIME_WHEEL_DECELERATION = 0.997;

/** Hide items whose wrapped center is outside the 5-row window. */
export const TIME_WHEEL_HIDE_AFTER_ROWS = 2.5;

/** Cap fling speed so Android velocity spikes cannot skip a full cycle. */
export const TIME_WHEEL_MAX_VELOCITY = 6500;

/**
 * Finger-up speed that flips a 2-row wheel (AM/PM) to the other value.
 * Below this, land on whichever row is closer.
 */
export const TIME_WHEEL_FINITE_FLIP_VELOCITY = 450;

/** Hours / minutes loop; AM/PM (2 values) stays a short finite wheel. */
export function shouldLoopTimeWheel(itemCount: number): boolean {
  'worklet';
  return itemCount > 2;
}

export function wrapIndex(index: number, itemCount: number): number {
  'worklet';
  if (itemCount <= 0) return 0;
  return ((index % itemCount) + itemCount) % itemCount;
}

/** Nearest item index for a (possibly unbounded) pixel offset. */
export function indexFromWheelOffset(
  offset: number,
  itemCount: number,
  rowHeight: number,
): number {
  'worklet';
  if (itemCount <= 0 || rowHeight <= 0) return 0;
  return wrapIndex(Math.round(offset / rowHeight), itemCount);
}

export function snapWheelOffset(
  offset: number,
  rowHeight: number,
): number {
  'worklet';
  if (rowHeight <= 0) return 0;
  return Math.round(offset / rowHeight) * rowHeight;
}

/** Last-item offset for a non-looping wheel (AM at 0, PM at one row). */
export function finiteWheelMaxOffset(
  itemCount: number,
  rowHeight: number,
): number {
  'worklet';
  if (itemCount <= 1 || rowHeight <= 0) return 0;
  return (itemCount - 1) * rowHeight;
}

/**
 * Where a finite wheel must land after a fling.
 * Never past the first/last row — rubber-band decay on 2 items flies both
 * labels out of the 5-row window so the column looks empty.
 */
export function finiteWheelSnapOffset(
  offset: number,
  velocity: number,
  itemCount: number,
  rowHeight: number,
): number {
  'worklet';
  const max = finiteWheelMaxOffset(itemCount, rowHeight);
  if (rowHeight <= 0) return 0;
  let projected = offset;
  if (itemCount <= 2) {
    if (velocity > TIME_WHEEL_FINITE_FLIP_VELOCITY) projected = max;
    else if (velocity < -TIME_WHEEL_FINITE_FLIP_VELOCITY) projected = 0;
  }
  const snapped = snapWheelOffset(projected, rowHeight);
  if (snapped < 0) return 0;
  if (snapped > max) return max;
  return snapped;
}

export function clampWheelVelocity(velocity: number): number {
  'worklet';
  if (velocity > TIME_WHEEL_MAX_VELOCITY) return TIME_WHEEL_MAX_VELOCITY;
  if (velocity < -TIME_WHEEL_MAX_VELOCITY) return -TIME_WHEEL_MAX_VELOCITY;
  return velocity;
}

/**
 * Offset that centers `targetIndex`, closest to `currentOffset`.
 * Looping takes the short way around (59 → 00 goes forward, not back 59 steps).
 */
export function offsetForWheelIndex(
  currentOffset: number,
  targetIndex: number,
  itemCount: number,
  rowHeight: number,
  loop: boolean,
): number {
  'worklet';
  if (itemCount <= 0 || rowHeight <= 0) return 0;
  const target = wrapIndex(targetIndex, itemCount);
  if (!loop) return target * rowHeight;
  const currentIndex = Math.round(currentOffset / rowHeight);
  const currentWrapped = wrapIndex(currentIndex, itemCount);
  let delta = target - currentWrapped;
  if (delta > itemCount / 2) delta -= itemCount;
  if (delta < -itemCount / 2) delta += itemCount;
  return (currentIndex + delta) * rowHeight;
}

/**
 * Item `itemIndex` Y relative to the center band.
 * Item 0 is centered when offset is 0. Looping wraps to the nearest copy.
 */
export function itemTranslateY(
  itemIndex: number,
  offset: number,
  itemCount: number,
  rowHeight: number,
  loop: boolean,
): number {
  'worklet';
  const raw = itemIndex * rowHeight - offset;
  if (!loop) return raw;
  const cycle = itemCount * rowHeight;
  if (cycle <= 0) return raw;
  let y = ((raw % cycle) + cycle) % cycle;
  if (y > cycle / 2) y -= cycle;
  return y;
}
