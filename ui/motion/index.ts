/**
 * Global motion — three languages plus one named exception:
 * - **fade**  — tabs, dialogs, section enter, content fade
 * - **push**  — stack drill-in only (`stackMotion.push` on real routes)
 * - **sheet** — pickers, forms, calculator, overlays
 * - **toggleSpring** — switch bounce only (not overlay motion)
 *
 * Do not invent per-feature Reanimated builders. Use presets / stackMotion / tabMotion.
 */

export {
  afterHostImeFocus,
  afterOverlayExit,
  afterOverlayReplace,
  overlayHostImeFocusDelay,
} from '@/ui/motion/afterOverlayExit';
export { DisclosureChevron } from '@/ui/motion/DisclosureChevron';
export { MotionView } from '@/ui/motion/MotionView';
export { SwapFadeView, useSwapFadeStyle } from '@/ui/motion/SwapFadeView';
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
  toggleSpring,
} from '@/ui/motion/tokens';
export { useModalShowFade } from '@/ui/motion/useModalShowFade';
export { useOverlayHandoff } from '@/ui/motion/useOverlayHandoff';
export { useOverlayMount } from '@/ui/motion/useOverlayMount';
export { useHideOverlayForSystemScreen } from '@/ui/motion/useHideOverlayForSystemScreen';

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
