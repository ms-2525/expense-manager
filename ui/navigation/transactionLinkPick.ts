/**
 * Bridge: full-screen search (mode=link) → form field.
 * Form registers a listener while mounted; search publishes the pick then backs out.
 * Pending pick covers the race where publish runs before the form re-focuses.
 */

export type TransactionLinkPick = {
  id: string;
  label: string;
};

type Listener = (pick: TransactionLinkPick) => void;

let listener: Listener | null = null;
let pending: TransactionLinkPick | null = null;

export function setTransactionLinkPickListener(next: Listener | null): void {
  listener = next;
  if (next && pending) {
    const pick = pending;
    pending = null;
    next(pick);
  }
}

export function publishTransactionLinkPick(pick: TransactionLinkPick): void {
  if (listener) {
    listener(pick);
    pending = null;
    return;
  }
  pending = pick;
}
