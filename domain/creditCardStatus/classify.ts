/**
 * Card tx as debit (outflow) or credit (inflow).
 *
 * Debit:  expense &gt; 0 · income &lt; 0 · transfer-out
 * Credit: expense &lt; 0 · income &gt; 0 · transfer-in
 */

import type { CreditCardStatusTxInput } from './types';

export type TxClass = 'debit' | 'credit' | 'ignore';

export function classifyCardTx(
  tx: CreditCardStatusTxInput,
  accountId: string,
): TxClass {
  if (tx.type === 'expense' && tx.outflowAccountId === accountId) {
    if (tx.expenseAmountMinor > 0) return 'debit';
    if (tx.expenseAmountMinor < 0) return 'credit';
    return 'ignore';
  }
  if (tx.type === 'income' && tx.inflowAccountId === accountId) {
    if (tx.incomeAmountMinor > 0) return 'credit';
    if (tx.incomeAmountMinor < 0) return 'debit';
    return 'ignore';
  }
  if (tx.type === 'transfer') {
    if (tx.outflowAccountId === accountId && tx.transferAmountMinor > 0) {
      return 'debit';
    }
    if (tx.inflowAccountId === accountId && tx.transferAmountMinor > 0) {
      return 'credit';
    }
  }
  return 'ignore';
}

export function debitMagnitude(
  tx: CreditCardStatusTxInput,
  accountId: string,
): number {
  if (classifyCardTx(tx, accountId) !== 'debit') return 0;
  if (tx.type === 'expense') return tx.expenseAmountMinor;
  if (tx.type === 'income') return -tx.incomeAmountMinor;
  if (tx.type === 'transfer') return tx.transferAmountMinor;
  return 0;
}

export function creditMagnitude(
  tx: CreditCardStatusTxInput,
  accountId: string,
): number {
  if (classifyCardTx(tx, accountId) !== 'credit') return 0;
  if (tx.type === 'expense') return -tx.expenseAmountMinor;
  if (tx.type === 'income') return tx.incomeAmountMinor;
  if (tx.type === 'transfer') return tx.transferAmountMinor;
  return 0;
}
