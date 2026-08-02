/**
 * Single source of truth for motion timing and distance.
 * Change values here — the whole app updates.
 *
 * Motion language (3 presets, one reason each):
 * - **fade** — same depth: tabs, blocking dialogs, content swaps
 * - **push** — go deeper: stack drill-in (platform default)
 * - **sheet** — temporary tool: pickers, calculator, transaction forms (fade from bottom)
 *
 * Durations stay short so motion feels crisp on mid-range Android without
 * looking abrupt (finance UI — calm, not playful).
 */

import { Easing } from 'react-native-reanimated';

/** Durations in milliseconds — snappy enough that UI never feels laggy. */
export const motionDuration = {
  /** Shell, dialogs, in-screen content fades. */
  fade: 140,
  /** Bottom-tab scene swap (locked: snappy fade). */
  tab: 80,
  /** Stack drill-in — keep under ~200ms so it never feels sticky. */
  push: 200,
  sheet: 260,
} as const;

/** Stagger for in-screen list reveals (keep low — many delayed rows feel laggy). */
export const motionStagger = {
  item: 18,
  maxItems: 3,
} as const;

/** Travel distance for sheet enter/exit (px). */
export const motionDistance = {
  /** Centered card rises slightly from below. */
  card: 36,
  /** Full-screen tools (calculator) use a stronger slide. */
  screen: 72,
} as const;

/** Shared easing — calm, no bounce (finance UI). Slightly sharper than pure cubic. */
export const motionEasing = {
  standard: Easing.bezier(0.25, 0.1, 0.25, 1),
  enter: Easing.bezier(0.2, 0, 0, 1),
  exit: Easing.bezier(0.3, 0, 1, 1),
} as const;

export type MotionLayer = 'fade' | 'sheet' | 'screenSheet';

/** Longest overlay exit — keep Modal mounted until animations finish. */
export const overlayExitDuration = Math.max(
  motionDuration.fade,
  motionDuration.sheet,
);

export function motionDurationForLayer(layer: MotionLayer): number {
  switch (layer) {
    case 'fade':
      return motionDuration.fade;
    case 'sheet':
    case 'screenSheet':
      return motionDuration.sheet;
  }
}

export function motionDistanceForLayer(layer: MotionLayer): number {
  switch (layer) {
    case 'fade':
      return 0;
    case 'sheet':
      return motionDistance.card;
    case 'screenSheet':
      return motionDistance.screen;
  }
}
