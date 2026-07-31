/**
 * Canonical transaction type union (PRD §10).
 * Single source for income / expense / transfer across domain and storage.
 */

export const TRANSACTION_TYPES = [
  'income',
  'expense',
  'transfer',
] as const;

export type TransactionType = (typeof TRANSACTION_TYPES)[number];

export function isTransactionType(value: string): value is TransactionType {
  return (TRANSACTION_TYPES as readonly string[]).includes(value);
}
