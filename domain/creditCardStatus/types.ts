/**
 * Credit-card status snapshot shapes (Cards tab).
 * Pure domain — no React / SQLite.
 */

export type CycleShellColor = 'blue' | 'red' | 'green';

/** Hub last-statement urgency pill. */
export type HubLastStatusKind = 'due_in' | 'overdue' | 'paid';

/** Detail due-date countdown while payment still pending. */
export type DaysPendingKind = 'due_in' | 'overdue';

/** Hub/Home warning triangle kind when a last statement still owes ≥ ₹1. */
export type HubWarningKind = 'due_soon' | 'overdue';

export type CreditCardStatusAccountInput = {
  id: string;
  name: string;
  icon: string | null;
  isArchived: boolean;
  /**
   * Account opening in cash-flow polarity (same as bank / ledger).
   * Debt is negative; overpay credit is positive.
   */
  openingBalanceMinor: number;
  openingAsOfDate: string;
  creditLimitMinor: number | null;
  billingCycleDay: number | null;
  /** Grace days after statement close (account.paymentDueDay). */
  paymentDueDay: number | null;
};

/**
 * Ledger facts for one card (storage maps rows into this shape).
 * Amounts use the same conventions as LedgerDeltaInput for that type.
 */
export type CreditCardStatusTxInput = {
  id: string;
  transactionDate: string;
  type: 'income' | 'expense' | 'transfer';
  expenseAmountMinor: number;
  incomeAmountMinor: number;
  transferAmountMinor: number;
  outflowAccountId: string | null;
  inflowAccountId: string | null;
  cashbackPercentBp: number;
  /** Card point value snapshot (paise per point; 100 = neutral ₹1.00). */
  rewardPointValuePaise: number;
};

export type CreditCardLimitSnapshot = {
  totalMinor: number;
  usedMinor: number;
  availableMinor: number;
};

export type HubLastStatus = {
  kind: HubLastStatusKind;
  /** Present for due_in / overdue. */
  days?: number;
};

export type HubLastStatement = {
  periodStartIso: string;
  periodEndIso: string;
  statementDateIso: string;
  /** Calendar days from today to last statement close. Negative = past. */
  statementDays: number;
  dueDateIso: string;
  dueMinor: number;
  paidMinor: number;
  pendingMinor: number;
  status: HubLastStatus;
};

export type HubCurrentStatement = {
  periodStartIso: string;
  periodEndIso: string;
  statementDateIso: string;
  /** Calendar days from today to statement close (0 = today). */
  statementDays: number;
  dueDateIso: string;
  /** Calendar days from today to due date. */
  dueDays: number;
};

export type CreditCardHubFields = {
  accountId: string;
  name: string;
  icon: string | null;
  archived: boolean;
  incomplete: boolean;
  /** Positive outstanding for limit / statement math. */
  outstandingMinor: number;
  /** Cash-flow display (debt negative) — same polarity as bank balances. */
  outstandingDisplayMinor: number;
  current: HubCurrentStatement | null;
  last: HubLastStatement | null;
  limit: CreditCardLimitSnapshot | null;
};

export type CoveredByPrior = {
  paymentDateIso: string;
  paymentId: string;
  note: string;
};

export type CreditCardCycleSnapshot = {
  id: string;
  color: CycleShellColor;
  isOpen: boolean;
  periodStartIso: string;
  periodEndIso: string;
  statementDateIso: string;
  dueDateIso: string;
  cfMinor: number;
  activityMinor: number;
  dueMinor: number;
  /** Closed only. */
  paidMinor: number | null;
  /** Closed only — remaining own-activity pot. */
  pendingMinor: number | null;
  /** Open only — CF + activity so far. */
  balancePositionMinor: number | null;
  cashbackMinor: number;
  lastPaymentDateIso: string | null;
  fullyPaidDateIso: string | null;
  paidLate: boolean;
  lateByDays: number | null;
  /** Closed pending: days relative to due. */
  daysPending: number | null;
  daysPendingKind: DaysPendingKind | null;
  /** Open: days until statement / due. */
  statementDays: number | null;
  dueDays: number | null;
  coveredByPrior: CoveredByPrior | null;
};

export type CreditCardStatusResult = {
  incomplete: boolean;
  outstandingMinor: number;
  outstandingDisplayMinor: number;
  hub: CreditCardHubFields;
  cycles: CreditCardCycleSnapshot[];
};
