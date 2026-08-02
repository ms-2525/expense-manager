export { MotionScene } from '@/ui/motion/MotionScene';
export { MotionView } from '@/ui/motion/MotionView';
export {
  stackMotion,
  tabMotion,
} from '@/ui/motion/navigation';
export {
  dialogOverlayMotion,
  fadeSceneMotion,
  pushSceneMotion,
  screenFadeMotion,
  screenSheetMotion,
  sheetOverlayMotion,
  type PushDirection,
} from '@/ui/motion/presets';
export {
  motionDistance,
  motionDuration,
  motionEasing,
  motionStagger,
  overlayExitDuration,
  type MotionLayer,
} from '@/ui/motion/tokens';
export { useOverlayMount } from '@/ui/motion/useOverlayMount';

import {
  dialogOverlayMotion,
  sheetOverlayMotion,
} from '@/ui/motion/presets';

/**
 * Overlay motion variants:
 * - dialog: fade (blocking confirm / delete)
 * - sheet: fade backdrop + card rises (pickers, editors)
 */
export type OverlayMotionVariant = 'dialog' | 'sheet';

export function overlayMotionPresets(variant: OverlayMotionVariant) {
  return variant === 'dialog'
    ? dialogOverlayMotion()
    : sheetOverlayMotion();
}
