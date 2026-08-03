/**
 * Reanimated enter/exit builders — durations + distances from tokens.
 * No withCallback / runOnJS — those crash on web Worklets UI runtime.
 * Overlay unmount timing: useOverlayMount + overlayExitDuration.
 *
 * App motion language (exactly three — see also stackMotion / tabMotion):
 * - **fade**  — dialogOverlay, screenFade, fadeScene, MotionView
 * - **push**  — native stack only (`stackMotion.push` in app/_layout) — not here
 * - **sheet** — sheetOverlay, screenSheet, sheetChrome
 *
 * Callers only pick a named preset. Never invent local FadeIn / SlideIn builders.
 */

import {
  FadeIn,
  FadeInDown,
  FadeOut,
  FadeOutDown,
} from 'react-native-reanimated';

import {
  motionDistance,
  motionDuration,
  motionEasing,
} from '@/ui/motion/tokens';

function fadeEnter() {
  return FadeIn.duration(motionDuration.fade).easing(motionEasing.enter);
}

function fadeExit() {
  return FadeOut.duration(motionDuration.fade).easing(motionEasing.exit);
}

/**
 * Sheet rise: fade + short translateY (not full-window SlideInDown).
 * Full-height slides felt choppy on mid-range Android for centered cards.
 */
function sheetEnter(distance: number) {
  return FadeInDown.duration(motionDuration.sheet)
    .easing(motionEasing.enter)
    .withInitialValues({
      opacity: 0,
      transform: [{ translateY: distance }],
    });
}

function sheetExit(distance: number) {
  return FadeOutDown.duration(motionDuration.sheet)
    .easing(motionEasing.exit)
    .withTargetValues({
      opacity: 0,
      transform: [{ translateY: distance }],
    });
}

// ── fade ───────────────────────────────────────────────────────────────────

/** Dialog / notice overlay — fade only. */
export function dialogOverlayMotion() {
  return {
    backdropEntering: fadeEnter(),
    backdropExiting: fadeExit(),
    contentEntering: fadeEnter(),
    contentExiting: fadeExit(),
  };
}

/** Full-screen tool — fade (PIN, attachment viewer). */
export function screenFadeMotion() {
  return {
    entering: fadeEnter(),
    exiting: fadeExit(),
  };
}

/** In-screen content / list chrome swap — fade only. */
export function fadeSceneMotion() {
  return {
    entering: fadeEnter(),
    exiting: fadeExit(),
  };
}

// ── sheet ──────────────────────────────────────────────────────────────────

/** Picker / editor sheet — backdrop fades, card rises slightly. */
export function sheetOverlayMotion() {
  const distance = motionDistance.card;
  return {
    backdropEntering: fadeEnter(),
    backdropExiting: fadeExit(),
    contentEntering: sheetEnter(distance),
    contentExiting: sheetExit(distance),
  };
}

/** Full-screen tool sheet (calculator). */
export function screenSheetMotion() {
  const distance = motionDistance.screen;
  return {
    entering: sheetEnter(distance),
    exiting: sheetExit(distance),
  };
}

/**
 * Short card rise — same distance as sheet overlay content.
 * In-list chrome (e.g. reorder “Done” bar).
 */
export function sheetChromeMotion() {
  const distance = motionDistance.card;
  return {
    entering: sheetEnter(distance),
    exiting: sheetExit(distance),
  };
}
