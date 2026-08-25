/**
 * Button colour matches the action. One chip (Settings Cancel look):
 * navy surface + hue border + hue label — never a solid fill.
 *
 * Stay / dismiss on popups is `DIALOG_DISMISS_VARIANT` (primary chip).
 * Screen Cancel stays `secondary`. SMS Dismiss stays `warning`.
 *
 * - Go → success — Share zip, Create & share, Accept, Relearn, Soft refresh
 * - Destroy → danger — Discard, Delete, Replace, Wipe, Clear, Cancel all
 */

export const DIALOG_DISMISS_VARIANT = 'primary' as const;

export function confirmPaint(destructive: boolean): {
  variant: 'success' | 'danger';
} {
  return { variant: destructive ? 'danger' : 'success' };
}
