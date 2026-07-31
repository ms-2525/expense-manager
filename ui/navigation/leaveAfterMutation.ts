/**
 * Safe exit after a successful write (save / delete that leaves the screen).
 *
 * Android Fabric crashes when a leaving screen still re-renders (loading
 * spinners, dialog close) while the stack detaches views:
 *   addViewAt → "The specified child already has a parent"
 *
 * Rules for callers:
 * - On success: call this and **do not** setState on the leaving screen after.
 * - On error: keep the screen mounted and clear loading / show error as usual.
 */

import { Keyboard } from 'react-native';

/**
 * Dismiss keyboard, then leave on the next frame so KASV/layout settle
 * before native stack detach.
 */
export function leaveAfterMutation(leave: () => void): void {
  Keyboard.dismiss();
  requestAnimationFrame(() => {
    leave();
  });
}

/**
 * After closing an overlay on the *same* screen, run `next` on the following
 * frame so Modal unmount and navigation/list updates do not race.
 */
export function afterOverlayClosed(next: () => void): void {
  Keyboard.dismiss();
  requestAnimationFrame(() => {
    next();
  });
}
