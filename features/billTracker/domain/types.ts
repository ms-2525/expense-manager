/**
 * Bill tracker — cycle / due calendar, not a ledger account.
 */

export const BILL_TRACKER_NAME_MAX = 80;

export type BillTracker = {
  id: string;
  name: string;
  icon: string | null;
  billingCycleDay: number;
  paymentGraceDays: number;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type BillTrackerPayment = {
  id: string;
  cycleId: string;
  amountMinor: number;
  paidOnIso: string;
};

export type BillTrackerCycle = {
  id: string;
  trackerId: string;
  closeIso: string;
  periodStartIso: string;
  periodEndIso: string;
  dueIso: string;
  statementAmountMinor: number | null;
  paidTicked: boolean;
  paidTickedOnIso: string | null;
  payments: readonly BillTrackerPayment[];
};

export type BillTrackerWriteInput = {
  name: string;
  icon: string | null;
  billingCycleDay: number;
  paymentGraceDays: number;
};
