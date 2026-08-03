/**
 * Statement cycle money — single rule set for amounts and list grouping.
 *
 *   CF + charges − paid = pending → next CF
 *
 * Windows (close C, due D, previous due D_prev):
 *   Charges = debits in [start, activityEnd]
 *           + credits in [start, activityEnd] with date &gt; D_prev
 *   Paid    = credits in (C, D]  (closed cycles only)
 *
 * Debit  = outflow · Credit = inflow (see classify.ts)
 */

import {
  classifyCardTx,
  creditMagnitude,
  debitMagnitude,
} from './classify';
import type { CreditCardStatusTxInput } from './types';

/** Shared date windows for one cycle’s money + list. */
export type CycleWindows = {
  periodStartIso: string;
  /** Inclusive period end for charges (close, or min(close, today) if open). */
  activityEndIso: string;
  closeIso: string;
  dueIso: string;
  prevDueIso: string | null;
  isOpen: boolean;
};

export type CycleMoney = {
  chargesMinor: number;
  paidMinor: number;
  lastPayDateIso: string | null;
};

export type StatementLineBucket = 'charges' | 'paid';

/** Which block a card line belongs to, or null if not on this cycle. */
export function statementLineBucket(
  tx: CreditCardStatusTxInput,
  accountId: string,
  w: CycleWindows,
): StatementLineBucket | null {
  const kind = classifyCardTx(tx, accountId);
  if (kind === 'ignore') return null;
  const d = tx.transactionDate;

  if (kind === 'debit') {
    if (d < w.periodStartIso || d > w.activityEndIso) return null;
    return 'charges';
  }

  // Credit → Paid after statement through due (closed only)
  if (!w.isOpen && d > w.closeIso && d <= w.dueIso) return 'paid';

  // Credit → nets into charges after previous due, inside period
  if (d < w.periodStartIso || d > w.activityEndIso) return null;
  if (w.prevDueIso != null && d <= w.prevDueIso) return null;
  return 'charges';
}

/** Charges + paid for one cycle (same bucket rules as the list). */
export function computeCycleMoney(
  txs: readonly CreditCardStatusTxInput[],
  accountId: string,
  w: CycleWindows,
): CycleMoney {
  let chargesMinor = 0;
  let paidMinor = 0;
  let lastPayDateIso: string | null = null;

  for (const tx of txs) {
    const bucket = statementLineBucket(tx, accountId, w);
    if (bucket == null) continue;

    if (bucket === 'paid') {
      const mag = creditMagnitude(tx, accountId);
      if (mag <= 0) continue;
      paidMinor += mag;
      if (lastPayDateIso == null || tx.transactionDate >= lastPayDateIso) {
        lastPayDateIso = tx.transactionDate;
      }
      continue;
    }

    // charges
    const kind = classifyCardTx(tx, accountId);
    if (kind === 'debit') {
      chargesMinor += debitMagnitude(tx, accountId);
    } else {
      chargesMinor -= creditMagnitude(tx, accountId);
    }
  }

  return { chargesMinor, paidMinor, lastPayDateIso };
}

/** Running outstanding (+debt) from opening + all txs. */
export function outstandingFromTxs(
  openingOutstandingMinor: number,
  txs: readonly CreditCardStatusTxInput[],
  accountId: string,
): number {
  let bal = openingOutstandingMinor;
  for (const tx of txs) {
    const kind = classifyCardTx(tx, accountId);
    if (kind === 'debit') bal += debitMagnitude(tx, accountId);
    else if (kind === 'credit') bal -= creditMagnitude(tx, accountId);
  }
  return bal;
}
