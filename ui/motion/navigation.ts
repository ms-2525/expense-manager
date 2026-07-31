/**
 * Stack / tab transition presets for Expo Router.
 *
 * - shell: fade — boot, onboarding, tab container, settings masters (gear)
 * - push: slide_from_right — drill into ledger, account forms
 * - sheet: slide_from_bottom — transaction add/edit over ledger (tool, not deeper nav)
 *
 * Push timing is native-stack default; overlay/tab timing lives in motionDuration.
 */

export const stackMotion = {
  shell: 'fade' as const,
  push: 'slide_from_right' as const,
  sheet: 'slide_from_bottom' as const,
};

/** Tab scenes swap in place — fade, not horizontal push. */
export const tabMotion = {
  scene: 'fade' as const,
};
