/**
 * Single source of truth for motion timing and distance.
 * Change values here — the whole app updates.
 *
 * Motion language (3 presets + one named exception):
 * - **fade** — same depth: tabs, blocking dialogs, content swaps
 * - **push** — go deeper: stack drill-in (platform default)
 * - **sheet** — temporary tool: pickers, calculator, transaction forms (fade from bottom)
 * - **toggleSpring** — PIN-style switch bounce only (not overlay motion)
 *
 * Durations stay short so motion feels crisp on mid-range Android without
 * looking abrupt (finance UI — calm, not playful).
 */

import { Easing } from 'react-native-reanimated';

/** Durations in milliseconds — snappy enough that UI never feels laggy. */
export const motionDuration = {
  /** Shell, dialogs, in-screen content fades. */
  fade: 140,
  /** Bottom-nav scene swap — same clock as `fade` (80ms read as no animation). */
  tab: 140,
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
  /**
   * Centered overlay cards (Search filters, pickers, Analysis/Cards/Budget
   * lists). Same travel as the calculator — 36px read as “no animation”.
   * Still FadeInDown, not full-window SlideInDown (choppy on mid-range Android).
   */
  card: 72,
  /** Full-screen tools (calculator). Keep equal to `card`. */
  screen: 72,
} as const;

/** Shared easing — calm, no bounce (finance UI). Slightly sharper than pure cubic. */
export const motionEasing = {
  standard: Easing.bezier(0.25, 0.1, 0.25, 1),
  enter: Easing.bezier(0.2, 0, 0, 1),
  exit: Easing.bezier(0.3, 0, 1, 1),
} as const;

/** Longest overlay exit — keep Modal mounted until animations finish. */
export const overlayExitDuration = Math.max(
  motionDuration.fade,
  motionDuration.sheet,
);

/**
 * Named exception to fade / push / sheet — switch bounce only.
 * Do not convert Toggle to withTiming; do not use this for overlays.
 */
export const toggleSpring = {
  damping: 28,
  stiffness: 420,
  mass: 0.4,
  overshootClamping: false,
} as const;
