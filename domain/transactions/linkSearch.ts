/**
 * Link-to-another-transaction row shape + primary amount helper.
 * Free-text notes/T-id matching lives in `transactionSearch` (08a).
 * Pure — no SQLite / React.
 */

import type { TransactionType } from './transactionType';
import { isFuzzySubsequenceMatch } from './fuzzySubsequence';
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

/**
 * Legacy broad matcher for the old link popup (pre-08a).
 * Prefer full-screen search + filters for new UI.
 * Notes/T-id use fuzzy subsequence; other fields stay substring.
 */
export function matchesTransactionLinkSearch(
  row: TransactionLinkSearchRow,
  rawQuery: string,
): boolean {
  const query = rawQuery.trim();
  if (!query) return true;

  if (matchesTransactionNotesOrDisplayId(row, query)) return true;

  const q = query.toLowerCase();
  if (row.transactionDate.toLowerCase().includes(q)) return true;
  if (row.paymentModeName?.toLowerCase().includes(q)) return true;
  if (row.payeeName?.toLowerCase().includes(q)) return true;

  for (const tag of row.tagNames) {
    if (isFuzzySubsequenceMatch(query, tag)) return true;
  }

  const digits = query.replace(/[^\d]/g, '');
  if (digits) {
    const absMinor = String(Math.abs(row.amountMinor));
    if (absMinor.includes(digits)) return true;
  }

  return false;
}

export { matchesTransactionNotesOrDisplayId };
