/**
 * Single source of truth for motion timing and distance.
 * Change values here — the whole app updates.
 *
 * Motion language (3 presets, one reason each):
 * - **fade** — same depth: tabs, blocking dialogs, content swaps
 * - **push** — go deeper: stack navigation (slide from right)
 * - **sheet** — temporary tool: pickers, calculator, transaction forms
 */

import { Easing } from 'react-native-reanimated';

/** Durations in milliseconds. */
export const motionDuration = {
  fade: 220,
  push: 300,
  sheet: 300,
} as const;

/** Stagger for in-screen list reveals. */
export const motionStagger = {
  item: 35,
  maxItems: 6,
} as const;

/** Travel distance for sheet enter/exit (px). */
export const motionDistance = {
  /** Centered card rises slightly from below. */
  card: 48,
  /** Full-screen tools (calculator) use a stronger slide. */
  screen: 96,
} as const;

/** Shared easing — calm, no bounce (finance UI). */
export const motionEasing = {
  standard: Easing.out(Easing.cubic),
  enter: Easing.out(Easing.cubic),
  exit: Easing.in(Easing.cubic),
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
