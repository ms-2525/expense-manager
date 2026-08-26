/**
 * Hub last-statement pills for a tracker cycle — same kinds as ledger Cards.
 */

import type { HubLastStatus } from '@/domain/creditCardStatus';
import { calendarDaysFromToday } from '@/domain/dates';

import {
  billTrackerPaidVia,
  isBillTrackerCyclePaid,
  mathsCoversStatement,
  paymentSumMinor,
  type BillTrackerPaidVia,
} from './paid';
import type { BillTrackerCycle } from './types';

export function trackerCyclePaidFacts(cycle: {
  statementAmountMinor: number | null;
  paidTicked: boolean;
  payments: readonly { amountMinor: number }[];
}): {
  paymentSumMinor: number;
  paid: boolean;
  dueMinor: number | null;
  pendingMinor: number | null;
  mathsCovers: boolean;
  via: BillTrackerPaidVia;
} {
  const sum = paymentSumMinor(cycle.payments);
  const mathsCovers = mathsCoversStatement({
    statementAmountMinor: cycle.statementAmountMinor,
    paymentSumMinor: sum,
    paymentCount: cycle.payments.length,
  });
  const paid = isBillTrackerCyclePaid({
    statementAmountMinor: cycle.statementAmountMinor,
    paymentSumMinor: sum,
    paymentCount: cycle.payments.length,
    ticked: cycle.paidTicked,
  });
  const dueMinor = cycle.statementAmountMinor;
  const pendingMinor =
    dueMinor == null ? null : dueMinor - sum;
  return {
    paymentSumMinor: sum,
    paid,
    dueMinor,
    pendingMinor,
    mathsCovers,
    via: billTrackerPaidVia({ ticked: cycle.paidTicked, mathsCovers }),
  };
}

export function trackerLastStatus(
  dueIso: string,
  paid: boolean,
  todayIso: string,
): HubLastStatus {
  if (paid) return { kind: 'paid' };
  const days = calendarDaysFromToday(dueIso, todayIso);
  if (days < 0) {
    return { kind: 'overdue', days: -days };
  }
  return { kind: 'due_in', days };
}

export function trackerCycleLastStatus(
  cycle: Pick<
    BillTrackerCycle,
    'dueIso' | 'statementAmountMinor' | 'paidTicked' | 'payments'
  >,
  todayIso: string,
): HubLastStatus {
  const { paid } = trackerCyclePaidFacts(cycle);
  return trackerLastStatus(cycle.dueIso, paid, todayIso);
}
