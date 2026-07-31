/**
 * Reanimated entering / exiting builders — durations from motionDuration.
 * No withCallback / runOnJS — those crash on web Worklets UI runtime.
 * Overlay unmount timing: useOverlayMount + overlayExitDuration.
 */

import {
  FadeIn,
  FadeOut,
  SlideInDown,
  SlideInLeft,
  SlideInRight,
  SlideOutDown,
  SlideOutLeft,
  SlideOutRight,
} from 'react-native-reanimated';

import { motionDuration, motionEasing } from '@/ui/motion/tokens';

function fadeEnter() {
  return FadeIn.duration(motionDuration.fade).easing(motionEasing.enter);
}

function fadeExit() {
  return FadeOut.duration(motionDuration.fade).easing(motionEasing.exit);
}

function sheetEnter() {
  return SlideInDown.duration(motionDuration.sheet).easing(motionEasing.enter);
}

function sheetExit() {
  return SlideOutDown.duration(motionDuration.sheet).easing(motionEasing.exit);
}

/** Dialog / notice overlay — fade only. */
export function dialogOverlayMotion() {
  return {
    backdropEntering: fadeEnter(),
    backdropExiting: fadeExit(),
    contentEntering: fadeEnter(),
    contentExiting: fadeExit(),
  };
}

/** Picker / editor sheet — backdrop fades, card rises. */
export function sheetOverlayMotion() {
  return {
    backdropEntering: fadeEnter(),
    backdropExiting: fadeExit(),
    contentEntering: sheetEnter(),
    contentExiting: sheetExit(),
  };
}

/** Full-screen tool (calculator). */
export function screenSheetMotion() {
  return {
    entering: sheetEnter(),
    exiting: sheetExit(),
  };
}

/** Full-screen tool — fade trial / dialog-style entry. */
export function screenFadeMotion() {
  return {
    entering: fadeEnter(),
    exiting: fadeExit(),
  };
}

/** Same stack route — content swap (fade only). */
export function fadeSceneMotion() {
  return {
    entering: fadeEnter(),
    exiting: fadeExit(),
  };
}

export type PushDirection = 'forward' | 'back';

/** In-screen drill when using a nested route is not warranted. Prefer fade on same stack screen. */
export function pushSceneMotion(direction: PushDirection) {
  const duration = motionDuration.push;
  if (direction === 'forward') {
    return {
      entering: SlideInRight.duration(duration).easing(motionEasing.enter),
      exiting: SlideOutLeft.duration(duration).easing(motionEasing.exit),
    };
  }
  return {
    entering: SlideInLeft.duration(duration).easing(motionEasing.enter),
    exiting: SlideOutRight.duration(duration).easing(motionEasing.exit),
  };
}
