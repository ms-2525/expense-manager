/**
 * Fully paid for a tracker cycle (no ledger).
 *
 * Auto-paid only when statement amount AND at least one payment exist
 * and payments ≥ statement. Otherwise only the Fully paid tick marks Paid.
 * Tick is sticky: maths never clears a tick.
 */

export type BillTrackerPaidInput = {
  statementAmountMinor: number | null;
  paymentSumMinor: number;
  paymentCount: number;
  ticked: boolean;
};

export function paymentSumMinor(
  payments: readonly { amountMinor: number }[],
): number {
  let sum = 0;
  for (const p of payments) {
    sum += p.amountMinor;
  }
  return sum;
}

/** Paid to paint: null when no payment rows (em dash, not ₹0). */
export function enteredPaymentSumMinor(
  payments: readonly { amountMinor: number }[],
): number | null {
  if (payments.length < 1) return null;
  return paymentSumMinor(payments);
}

/** Remaining due when statement is filled; null when statement is blank. */
export function cyclePendingMinor(
  statementAmountMinor: number | null,
  paymentSum: number,
): number | null {
  if (statementAmountMinor == null) return null;
  return statementAmountMinor - paymentSum;
}

export function mathsCoversStatement(input: {
  statementAmountMinor: number | null;
  paymentSumMinor: number;
  paymentCount: number;
}): boolean {
  if (input.statementAmountMinor == null) return false;
  if (input.paymentCount < 1) return false;
  return input.paymentSumMinor >= input.statementAmountMinor;
}

export function isBillTrackerCyclePaid(input: BillTrackerPaidInput): boolean {
  if (input.ticked) return true;
  return mathsCoversStatement(input);
}

/** How a cycle is Paid — toggle, payments covering the statement, both, or not. */
export type BillTrackerPaidVia = 'unpaid' | 'toggle' | 'maths' | 'both';

export function billTrackerPaidVia(input: {
  ticked: boolean;
  mathsCovers: boolean;
}): BillTrackerPaidVia {
  if (input.mathsCovers && input.ticked) return 'both';
  if (input.mathsCovers) return 'maths';
  if (input.ticked) return 'toggle';
  return 'unpaid';
}
