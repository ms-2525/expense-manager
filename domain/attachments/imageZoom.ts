/**
 * Photo fullscreen zoom steps (button +/−).
 * Pinch / double-tap stay on `@likashefqet/react-native-image-zoom`.
 * That library’s `zoom({ scale })` with scale ≤ 1 always resets — use `reset`
 * when the next step is min, not `zoom({ scale: 1 })`.
 */

export const IMAGE_ZOOM_MIN_SCALE = 1;
export const IMAGE_ZOOM_MAX_SCALE = 5;
export const IMAGE_ZOOM_STEP = 1;

export type ImageZoomCommand =
  | { type: 'noop' }
  | { type: 'reset' }
  | { type: 'zoom'; scale: number };

export function nextImageZoomScale(
  current: number,
  direction: 'in' | 'out',
): number {
  if (direction === 'in') {
    const next =
      Math.floor(current / IMAGE_ZOOM_STEP + 1e-6) * IMAGE_ZOOM_STEP +
      IMAGE_ZOOM_STEP;
    return Math.min(IMAGE_ZOOM_MAX_SCALE, next);
  }
  const next =
    Math.ceil(current / IMAGE_ZOOM_STEP - 1e-6) * IMAGE_ZOOM_STEP -
    IMAGE_ZOOM_STEP;
  return Math.max(IMAGE_ZOOM_MIN_SCALE, next);
}

export function imageZoomPercentLabel(scale: number): string {
  return `${Math.max(0, Math.round(scale * 100))}%`;
}

export function imageZoomCommand(
  current: number,
  direction: 'in' | 'out',
): ImageZoomCommand {
  const next = nextImageZoomScale(current, direction);
  if (next <= IMAGE_ZOOM_MIN_SCALE) {
    return current <= IMAGE_ZOOM_MIN_SCALE + 1e-6
      ? { type: 'noop' }
      : { type: 'reset' };
  }
  if (Math.abs(next - current) < 1e-6) {
    return { type: 'noop' };
  }
  return { type: 'zoom', scale: next };
}
