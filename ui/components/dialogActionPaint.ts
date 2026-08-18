/**
 * Popup button colour matches the action. One rule for every WarningDialog
 * (and the SMS refresh chooser Soft / Hard pair).
 *
 * - Stay / dismiss → primary (solid blue) — Keep editing, Not now, Cancel, OK
 * - Constructive go → success + filled (solid green) — Share zip, Restore, Accept
 * - Destructive go → danger + filled (solid red) — Discard, Delete, Replace, Wipe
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
