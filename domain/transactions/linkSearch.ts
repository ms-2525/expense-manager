/**
 * Link-to-another-transaction row shape + primary amount helper.
 * Free-text notes/T-id matching lives in `transactionSearch` (08a).
 * Pure — no SQLite / React.
 */

import type { TransactionType } from './transactionType';
import { matchesSearchQueryInFields } from './fuzzySubsequence';
import { matchesTransactionNotesOrDisplayId } from './transactionSearch';

export type TransactionLinkSearchRow = {
  id: string;
  displayId: string;
  transactionDate: string;
  type: TransactionType;
  remarks: string | null;
  /** Primary amount in minor units (signed for expense refunds). */
  amountMinor: number;
  paymentModeName: string | null;
  payeeName: string | null;
  tagNames: string[];
};

/**
 * Account the form and the read-only detail show.
 * Income uses the inflow account. Expense and transfer use the outflow account.
 * Reward stamping is different: a transfer has no primary account.
 */
export function transactionPrimaryAccountId(tx: {
  type: TransactionType;
  inflowAccountId: string | null;
  outflowAccountId: string | null;
}): string | null {
  if (tx.type === 'income') return tx.inflowAccountId;
  return tx.outflowAccountId;
}

export function transactionPrimaryAmountMinor(
  tx: {
    type: TransactionType;
    incomeAmountMinor?: number;
    expenseAmountMinor?: number;
    transferAmountMinor?: number;
  },
): number {
  const income = tx.incomeAmountMinor ?? 0;
  const expense = tx.expenseAmountMinor ?? 0;
  const transfer = tx.transferAmountMinor ?? 0;
  switch (tx.type) {
    case 'income':
      return income;
    case 'expense':
      return expense;
    case 'transfer':
      return transfer;
  }
}

type PrimaryAmountTx = {
  type: TransactionType;
  incomeAmountMinor?: number;
  expenseAmountMinor?: number;
  transferAmountMinor?: number;
};

/**
 * Multi-account list cash-flow sign from type + primary (form) amount.
 * Shared by global list, search, analysis, import preview, catch-up:
 * - Expense spend (positive form) → negative (outflow)
 * - Expense refund (negative form) → positive (inflow)
 * - Income / transfer → as entered
 */
export function cashFlowListSignedAmountMinor(
  type: TransactionType,
  primaryAmountMinor: number,
): number {
  return type === 'expense' ? -primaryAmountMinor : primaryAmountMinor;
}

/**
 * Signed amount for multi-account list cards from role columns.
 * Delegates to {@link cashFlowListSignedAmountMinor}.
 */
export function globalListSignedAmountMinor(tx: PrimaryAmountTx): number {
  return cashFlowListSignedAmountMinor(
    tx.type,
    transactionPrimaryAmountMinor(tx),
  );
}

/**
 * Detail-screen cash-flow net: this txn + every linked partner.
 * Same signing as global list cards — overall money in/out, not form columns:
 * - Expense spend (positive form) → negative
 * - Expense refund (negative form) → positive
 * - Income as entered
 * - Transfer = entered amount (From side magnitude)
 */
export function linkedNetAmountMinor(
  current: PrimaryAmountTx,
  partners: readonly PrimaryAmountTx[],
): number {
  let sum = globalListSignedAmountMinor(current);
  for (const p of partners) {
    sum += globalListSignedAmountMinor(p);
  }
  return sum;
}

/**
 * Legacy broad matcher for the old link popup (pre-08a).
 * Prefer full-screen search + filters for new UI.
 * Shared A1 token match across notes, T-id, date, mode, payee, tags, amount digits.
 */
export function matchesTransactionLinkSearch(
  row: TransactionLinkSearchRow,
  rawQuery: string,
): boolean {
  const query = rawQuery.trim();
  if (!query) return true;

  // Prefer notes/T-id path first (same brain as main search).
  if (matchesTransactionNotesOrDisplayId(row, query)) return true;

  const bareId = row.displayId.replace(/^t-?/i, '');
  const absMinor = String(Math.abs(row.amountMinor));
  return matchesSearchQueryInFields(query, [
    row.displayId,
    bareId,
    row.remarks,
    row.transactionDate,
    row.paymentModeName,
    row.payeeName,
    ...row.tagNames,
    absMinor,
  ]);
}

export { matchesTransactionNotesOrDisplayId };
