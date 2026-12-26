/**
 * Orange warning on a Cards hub tile — last statement still due (not
 * overdue) and at least ₹1 still pending. Ledger and tracker tiles share
 * this; do not pass a looser dueSoon override.
 */

import type {
  CreditCardHubFields,
  HubWarningKind,
} from '@/domain/creditCardStatus';
import { isSettledForStatus } from '@/domain/creditCardStatus';

/** Orange due-soon or red overdue triangle — null = settled / missing / incomplete. */
export function hubWarningKind(hub: CreditCardHubFields): HubWarningKind | null {
  if (hub.incomplete || !hub.last) return null;
  if (isSettledForStatus(hub.last.pendingMinor)) return null;
  if (hub.last.status.kind === 'due_in') return 'due_soon';
  if (hub.last.status.kind === 'overdue') return 'overdue';
  return null;
}

export function showHubDueSoonWarning(hub: CreditCardHubFields): boolean {
  return hubWarningKind(hub) === 'due_soon';
}

/** Red warning on a Cards hub tile — last statement overdue with ≥ ₹1 pending. */
export function showHubOverdueWarning(hub: CreditCardHubFields): boolean {
  return hubWarningKind(hub) === 'overdue';
}
