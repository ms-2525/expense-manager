/**
 * Tracker rows for the shared Android card-reminder jobs.
 */

import type { CardPaymentReminderRow } from '@/domain/creditCardStatus';

import { trackerCyclePaidFacts, trackerLastStatus } from './hubStatus';
import type { BillTracker, BillTrackerCycle } from './types';

function urgencyLabel(status: {
  kind: 'paid' | 'due_in' | 'overdue';
  days?: number;
}): string {
  if (status.kind === 'paid') return 'Paid';
  const n = status.days ?? 0;
  const unit = n === 1 ? 'day' : 'days';
  if (status.kind === 'overdue') return `Overdue ${n} ${unit}`;
  return `Due in ${n} ${unit}`;
}

export function collectBillTrackerPaymentReminders(
  rows: readonly {
    tracker: BillTracker;
    lastClosed: BillTrackerCycle | null;
  }[],
  todayIso: string,
): CardPaymentReminderRow[] {
  const out: CardPaymentReminderRow[] = [];
  for (const row of rows) {
    const last = row.lastClosed;
    if (!last) continue;
    const facts = trackerCyclePaidFacts(last);
    if (facts.paid) continue;
    const status = trackerLastStatus(last.dueIso, false, todayIso);
    out.push({
      accountId: row.tracker.id,
      name: row.tracker.name,
      pendingMinor: Math.max(0, facts.pendingMinor ?? 0),
      dueDateIso: last.dueIso,
      urgencyLabel: urgencyLabel(status),
      amountKnown: facts.dueMinor != null,
    });
  }
  return out;
}
