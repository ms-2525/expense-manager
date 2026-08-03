/**
 * Global motion — one library, three languages:
 * - **fade**  — tabs, dialogs, section enter, content fade
 * - **push**  — stack drill-in only (`stackMotion.push` on real routes)
 * - **sheet** — pickers, forms, calculator, overlays
 *
 * Do not invent per-feature Reanimated builders. Use presets / stackMotion / tabMotion.
 */

export { afterOverlayExit } from '@/ui/motion/afterOverlayExit';
export { MotionView } from '@/ui/motion/MotionView';
export {
  stackMotion,
  tabMotion,
} from '@/ui/motion/navigation';
export {
  dialogOverlayMotion,
  fadeSceneMotion,
  screenFadeMotion,
  screenSheetMotion,
  sheetChromeMotion,
  sheetOverlayMotion,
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
 * Overlay motion variants (CenteredOverlay):
 * - dialog: fade (blocking confirm / delete)
 * - sheet: fade backdrop + short card rise (pickers, editors)
 */
export type OverlayMotionVariant = 'dialog' | 'sheet';

export function overlayMotionPresets(variant: OverlayMotionVariant) {
  return variant === 'dialog'
    ? dialogOverlayMotion()
    : sheetOverlayMotion();
}
