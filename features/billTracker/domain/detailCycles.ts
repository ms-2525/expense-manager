/**
 * Map tracker cycles onto CardsCycleCard snapshots.
 * Ledger CF / charges / cashback stay unused — the card hides those extras.
 *
 * Fully paid date: first payment day that covers the statement, else the tick
 * day. Maths still win if the tick is off (isBillTrackerCyclePaid).
 */

import type { CreditCardCycleSnapshot } from '@/domain/creditCardStatus';
import { calendarDaysFromToday } from '@/domain/dates';

import { trackerCyclePaidFacts, trackerLastStatus } from './hubStatus';
import {
  enteredPaymentSumMinor,
  mathsCoversStatement,
  type BillTrackerPaidVia,
} from './paid';
import type { BillTrackerCycle, BillTrackerPayment } from './types';

export type TrackerOpenCycle = {
  startIso: string;
  closeIso: string;
  dueIso: string;
};

export type TrackerDetailCyclePaint = {
  snapshot: CreditCardCycleSnapshot;
  unspecifiedDue: boolean;
  /** Closed cycle tap target. Open current has no log row yet. */
  closeIso: string | null;
  /** How Fully paid was reached — compact chip on the cycle card. */
  paidVia: BillTrackerPaidVia;
};

function sortedPayments(
  payments: readonly BillTrackerPayment[],
): BillTrackerPayment[] {
  return [...payments].sort((a, b) => {
    if (a.paidOnIso < b.paidOnIso) return -1;
    if (a.paidOnIso > b.paidOnIso) return 1;
    return a.id.localeCompare(b.id);
  });
}

export function trackerLastPaymentDateIso(
  payments: readonly BillTrackerPayment[],
): string | null {
  let latest: string | null = null;
  for (const p of payments) {
    if (latest == null || p.paidOnIso > latest) latest = p.paidOnIso;
  }
  return latest;
}

/** First payment date whose running total covers the statement. */
export function trackerPaymentsCoveredOnIso(cycle: {
  statementAmountMinor: number | null;
  payments: readonly BillTrackerPayment[];
}): string | null {
  if (cycle.statementAmountMinor == null) return null;
  if (cycle.payments.length < 1) return null;
  let cum = 0;
  for (const p of sortedPayments(cycle.payments)) {
    cum += p.amountMinor;
    if (cum >= cycle.statementAmountMinor) return p.paidOnIso;
  }
  return null;
}

/**
 * Date shown as Fully paid on.
 * Maths date wins over the tick date when payments already cover.
 */
export function trackerFullyPaidDateIso(cycle: BillTrackerCycle): string | null {
  const facts = trackerCyclePaidFacts(cycle);
  if (!facts.paid) return null;
  if (
    mathsCoversStatement({
      statementAmountMinor: cycle.statementAmountMinor,
      paymentSumMinor: facts.paymentSumMinor,
      paymentCount: cycle.payments.length,
    })
  ) {
    return trackerPaymentsCoveredOnIso(cycle);
  }
  return cycle.paidTickedOnIso ?? trackerLastPaymentDateIso(cycle.payments);
}

export function trackerOpenCycleSnapshot(
  current: TrackerOpenCycle,
  todayIso: string,
): CreditCardCycleSnapshot {
  return {
    id: `open:${current.closeIso}`,
    color: 'blue',
    isOpen: true,
    periodStartIso: current.startIso,
    periodEndIso: current.closeIso,
    statementDateIso: current.closeIso,
    dueDateIso: current.dueIso,
    cfMinor: 0,
    activityMinor: 0,
    dueMinor: 0,
    paidMinor: null,
    pendingMinor: null,
    balancePositionMinor: null,
    cashbackMinor: 0,
    lastPaymentDateIso: null,
    fullyPaidDateIso: null,
    paidLate: false,
    lateByDays: null,
    daysPending: null,
    daysPendingKind: null,
    statementDays: calendarDaysFromToday(current.closeIso, todayIso),
    dueDays: calendarDaysFromToday(current.dueIso, todayIso),
    coveredByPrior: null,
  };
}

export function trackerClosedCycleSnapshot(
  cycle: BillTrackerCycle,
  todayIso: string,
): CreditCardCycleSnapshot {
  const facts = trackerCyclePaidFacts(cycle);
  const lastPay = trackerLastPaymentDateIso(cycle.payments);
  const fullyPaidDateIso = trackerFullyPaidDateIso(cycle);
  const paidLate =
    fullyPaidDateIso != null && fullyPaidDateIso > cycle.dueIso;
  const lastStatus = trackerLastStatus(cycle.dueIso, facts.paid, todayIso);
  const daysPending =
    lastStatus.kind === 'paid' ? null : lastStatus.days ?? null;
  const daysPendingKind =
    lastStatus.kind === 'paid' ? null : lastStatus.kind;

  return {
    id: cycle.id,
    color: facts.paid ? 'green' : 'red',
    isOpen: false,
    periodStartIso: cycle.periodStartIso,
    periodEndIso: cycle.periodEndIso,
    statementDateIso: cycle.closeIso,
    dueDateIso: cycle.dueIso,
    cfMinor: 0,
    activityMinor: 0,
    dueMinor: facts.dueMinor ?? 0,
    paidMinor: enteredPaymentSumMinor(cycle.payments),
    pendingMinor: facts.pendingMinor ?? 0,
    balancePositionMinor: null,
    cashbackMinor: 0,
    lastPaymentDateIso: lastPay,
    fullyPaidDateIso,
    paidLate,
    lateByDays: paidLate
      ? calendarDaysFromToday(fullyPaidDateIso, cycle.dueIso)
      : null,
    daysPending,
    daysPendingKind,
    statementDays: null,
    dueDays: null,
    coveredByPrior: null,
  };
}

/** Open current first, then closed newest-first — same order as ledger Cards. */
export function buildTrackerDetailCycles(
  current: TrackerOpenCycle,
  closed: readonly BillTrackerCycle[],
  todayIso: string,
): TrackerDetailCyclePaint[] {
  const open: TrackerDetailCyclePaint = {
    snapshot: trackerOpenCycleSnapshot(current, todayIso),
    unspecifiedDue: false,
    closeIso: null,
    paidVia: 'unpaid',
  };
  const closedPaint: TrackerDetailCyclePaint[] = closed.map((cycle) => ({
    snapshot: trackerClosedCycleSnapshot(cycle, todayIso),
    unspecifiedDue: cycle.statementAmountMinor == null,
    closeIso: cycle.closeIso,
    paidVia: trackerCyclePaidFacts(cycle).via,
  }));
  return [open, ...closedPaint];
}

export function fullyPaidTickHint(input: {
  mathsCovers: boolean;
  ticked: boolean;
  /** Blank statement never auto-pays from payments alone. */
  statementBlank?: boolean;
}): string {
  if (input.mathsCovers) {
    return 'Payments cover the statement. Switching the tick off still leaves this Paid.';
  }
  if (input.ticked) {
    return 'This cycle is marked paid.';
  }
  if (input.statementBlank) {
    return 'With no statement amount, only this toggle marks the cycle paid.';
  }
  return 'Turn on if you paid without listing each transfer.';
}
