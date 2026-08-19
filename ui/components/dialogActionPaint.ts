/**
 * Button colour matches the action. One meaning, two chromes:
 *
 * - Popup (`dialogConfirmPaint`) — solid fill + white label
 * - Screen (`screenConfirmPaint`) — soft well + hue label (same as form Save/Delete)
 *
 * Stay / dismiss on popups is `DIALOG_DISMISS_VARIANT` (primary).
 * Screen Cancel / Dismiss stay `warning` (amber) — reversible, not a confirm.
 *
 * - Constructive go → success — Share zip, Restore, Accept, Relearn, Soft refresh
 * - Destructive go → danger — Discard, Delete, Replace, Wipe, Clear, Cancel all, Hard refresh
 */

export const DIALOG_DISMISS_VARIANT = 'primary' as const;

export function dialogConfirmPaint(destructive: boolean): {
  variant: 'success' | 'danger';
  filled: true;
} {
  return destructive
    ? { variant: 'danger', filled: true }
    : { variant: 'success', filled: true };
}

/** Same go / destroy hues as the popup, without the solid fill. */
export function screenConfirmPaint(destructive: boolean): {
  variant: 'success' | 'danger';
} {
  const { variant } = dialogConfirmPaint(destructive);
  return { variant };
}
