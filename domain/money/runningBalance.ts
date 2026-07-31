/**
 * Pure running-balance engine (PRD §9.3, §10.5–10.6).
 * No SQLite / no display formatting — storage maps rows in; UI formats out.
 */

import type { TransactionType } from '@/domain/transactions';

import { assertIntegerMinor } from './minorUnits';

/** Account kinds that affect how deltas apply (PRD §9.3). */
export type AccountMoneyKind = 'asset' | 'credit_card';

/** @deprecated Use `TransactionType` from `@/domain/transactions`. */
export type LedgerTransactionType = TransactionType;

/**
 * Minimal facts domain needs from one ledger-affecting row
 * for a single account perspective.
 */
export type LedgerDeltaInput = {
  /** Stable id for pairing running balance to a list row */
  id: string;
  /** ISO YYYY-MM-DD */
  transactionDate: string;
  /** Optional wall-clock time; nulls sort before timed rows on same date. */
  transactionTime: string | null;
  sortKey: number;
  createdAt: string;
  type: LedgerTransactionType;
  incomeAmountMinor: number;
  expenseAmountMinor: number;
  transferAmountMinor: number;
  outflowAccountId: string | null;
  inflowAccountId: string | null;
};

export type RunningBalanceLine = {
  transactionId: string;
  /** Balance of this account after this line in sort order */
  balanceAfterMinor: number;
  /** Signed delta applied to this account by this line */
  deltaMinor: number;
};

export type RunningBalanceResult = {
  lines: RunningBalanceLine[];
  /** Final balance = last line’s balanceAfter, or opening if no lines */
  currentBalanceMinor: number;
};

/**
 * Signed minor delta for one account from one transaction (PRD §9.3).
 * Returns 0 when the row does not touch the account.
 *
 * Credit-card income into the card reduces outstanding (− income).
 */
export function signedDeltaForAccount(
  tx: LedgerDeltaInput,
  accountId: string,
  accountKind: AccountMoneyKind,
): number {
  assertIntegerMinor(tx.incomeAmountMinor);
  assertIntegerMinor(tx.expenseAmountMinor);
  assertIntegerMinor(tx.transferAmountMinor);

  if (accountKind === 'credit_card') {
    if (tx.type === 'expense' && tx.outflowAccountId === accountId) {
      // Spend increases outstanding; negative expense (refund) reduces it.
      return tx.expenseAmountMinor;
    }
    if (tx.type === 'transfer') {
      if (tx.inflowAccountId === accountId) {
        // Payment to card reduces outstanding.
        return -tx.transferAmountMinor;
      }
      if (tx.outflowAccountId === accountId) {
        // Cash-advance style outflow increases outstanding.
        return tx.transferAmountMinor;
      }
    }
    if (tx.type === 'income' && tx.inflowAccountId === accountId) {
      // Rare; treat as reducing outstanding.
      return -tx.incomeAmountMinor;
    }
    return 0;
  }

  // Asset accounts
  if (tx.type === 'income' && tx.inflowAccountId === accountId) {
    return tx.incomeAmountMinor;
  }
  if (tx.type === 'expense' && tx.outflowAccountId === accountId) {
    // Negative expense (refund) increases balance: −(−50) = +50
    return -tx.expenseAmountMinor;
  }
  if (tx.type === 'transfer') {
    if (tx.outflowAccountId === accountId) {
      return -tx.transferAmountMinor;
    }
    if (tx.inflowAccountId === accountId) {
      return tx.transferAmountMinor;
    }
  }
  return 0;
}

/**
 * Sort order PRD §10.6:
 * 1. transaction_date ascending
 * 2. transaction_time (nulls first / date-only before timed)
 * 3. sort_key ascending
 * 4. created_at ascending
 */
export function sortLedgerInputs(
  rows: readonly LedgerDeltaInput[],
): LedgerDeltaInput[] {
  return [...rows].sort((a, b) => {
    if (a.transactionDate < b.transactionDate) return -1;
    if (a.transactionDate > b.transactionDate) return 1;

    const timeA = a.transactionTime ?? '';
    const timeB = b.transactionTime ?? '';
    if (timeA < timeB) return -1;
    if (timeA > timeB) return 1;

    if (a.sortKey !== b.sortKey) return a.sortKey - b.sortKey;

    if (a.createdAt < b.createdAt) return -1;
    if (a.createdAt > b.createdAt) return 1;
    return 0;
  });
}

/**
 * Deep engine: opening + ordered deltas → per-line balances + current.
 */
export function computeRunningBalances(
  openingMinor: number,
  accountId: string,
  accountKind: AccountMoneyKind,
  rows: readonly LedgerDeltaInput[],
): RunningBalanceResult {
  assertIntegerMinor(openingMinor);

  const ordered = sortLedgerInputs(rows);
  const lines: RunningBalanceLine[] = [];
  let balance = openingMinor;

  for (const tx of ordered) {
    const delta = signedDeltaForAccount(tx, accountId, accountKind);
    // Skip rows that don't touch this account (caller may over-include).
    if (delta === 0 && !touchesAccount(tx, accountId)) {
      continue;
    }
    balance += delta;
    assertIntegerMinor(balance);
    lines.push({
      transactionId: tx.id,
      balanceAfterMinor: balance,
      deltaMinor: delta,
    });
  }

  return {
    lines,
    currentBalanceMinor: balance,
  };
}

function touchesAccount(tx: LedgerDeltaInput, accountId: string): boolean {
  return (
    tx.outflowAccountId === accountId || tx.inflowAccountId === accountId
  );
}
