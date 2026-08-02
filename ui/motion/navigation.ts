/**
 * Stack / tab transition presets for Expo Router.
 *
 * Three roles (durations from tokens):
 * - **push** — drill deeper (ledger, accounts) → platform `default`
 * - **sheet** — transaction tools (detail, edit, new) → `fade_from_bottom`
 * - **shell / tabs** — same depth: shell fade; bottom tabs fade (snappier)
 *
 * Native-stack `animationDuration` and tab `transitionSpec` use motionDuration
 * so stack, tabs, and Reanimated overlays share one clock.
 */

import { motionDuration } from '@/ui/motion/tokens';

export const stackMotion = {
  /** Same-depth stack hops (settings masters, root shell). */
  shell: 'fade' as const,
  /** Platform-native stack push. */
  push: 'default' as const,
  /** Soft rise + fade for temporary tools. */
  sheet: 'fade_from_bottom' as const,
  pushDuration: motionDuration.push,
  sheetDuration: motionDuration.sheet,
  shellDuration: motionDuration.fade,
};

/** Bottom-nav scene swap — fade, snappier than shell/dialog fade. */
export const tabMotion = {
  scene: 'fade' as const,
  duration: motionDuration.tab,
};
