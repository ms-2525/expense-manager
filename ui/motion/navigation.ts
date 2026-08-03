/**
 * Stack / tab transition presets for Expo Router — the **push** and **fade**
 * legs of the global three-language motion system.
 *
 * - **push** — drill deeper (ledger, analysis report, accounts) → platform `default`
 * - **sheet** — temporary tools (txn form, account form) → `fade_from_bottom`
 * - **shell / tabs** — same depth: fade
 *
 * Durations share `motionDuration` with Reanimated overlays so the whole app
 * shares one clock.
 */

import { motionDuration } from '@/ui/motion/tokens';

export const stackMotion = {
  /** Same-depth stack hops (settings masters, root shell). */
  shell: 'fade' as const,
  /** Platform-native stack push — Analysis reports use this, same as ledger. */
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
