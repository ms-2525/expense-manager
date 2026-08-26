/**
 * Orange warning on a Cards hub tile — last statement still due (not
 * overdue) and at least ₹1 still pending. Ledger and tracker tiles share
 * this; do not pass a looser dueSoon override.
 */

import type { CreditCardHubFields } from '@/domain/creditCardStatus';
import { isSettledForStatus } from '@/domain/creditCardStatus';

export function showHubDueSoonWarning(hub: CreditCardHubFields): boolean {
  if (hub.incomplete || !hub.last) return false;
  return (
    hub.last.status.kind === 'due_in' &&
    !isSettledForStatus(hub.last.pendingMinor)
  );
}
