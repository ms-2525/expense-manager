/**
 * Arms reopen of a picker sheet after Manage (gear → Settings → Back).
 * Pure flag protocol — UI hooks call `arm` on sheet-gear press and
 * `consumeOnFocus` when the form screen regains focus.
 */

export type ManageGearReopenGate = {
  /** Call when the user taps the gear on an open picker sheet. */
  arm: () => void;
  /**
   * Call on screen focus. Returns true once after an `arm`, then clears.
   * Closed-field gears never arm — Back leaves the sheet closed.
   */
  consumeOnFocus: () => boolean;
};

export function createManageGearReopenGate(): ManageGearReopenGate {
  let pending = false;
  return {
    arm() {
      pending = true;
    },
    consumeOnFocus() {
      if (!pending) return false;
      pending = false;
      return true;
    },
  };
}
