/**
 * Statement list: map ledger lines into Cycle charges / Paid groups.
 */

import {
  statementLineBucket,
  type CycleWindows,
  type StatementLineBucket,
} from './cycleMath';
import type { CreditCardStatusTxInput } from './types';

export type StatementLineCandidate = {
  id: string;
  transactionDate: string;
  type: CreditCardStatusTxInput['type'];
  expenseAmountMinor: number;
  incomeAmountMinor: number;
  transferAmountMinor: number;
  outflowAccountId: string | null;
  inflowAccountId: string | null;
};

export type StatementLineBounds = CycleWindows & {
  accountId: string;
};

function toTx(line: StatementLineCandidate): CreditCardStatusTxInput {
  return {
    id: line.id,
    transactionDate: line.transactionDate,
    type: line.type,
    expenseAmountMinor: line.expenseAmountMinor,
    incomeAmountMinor: line.incomeAmountMinor,
    transferAmountMinor: line.transferAmountMinor,
    outflowAccountId: line.outflowAccountId,
    inflowAccountId: line.inflowAccountId,
    cashbackPercentBp: 0,
    // Bucketing ignores cashback; neutral keeps the shared input shape.
    rewardPointValuePaise: 100,
  };
}

export function lineBucket(
  line: StatementLineCandidate,
  bounds: StatementLineBounds,
): StatementLineBucket | null {
  return statementLineBucket(toTx(line), bounds.accountId, bounds);
}

/** Split newest-first lines into charges then paid (order preserved). */
export function partitionStatementLines<T extends StatementLineCandidate>(
  linesNewest: readonly T[],
  bounds: StatementLineBounds,
): { charges: T[]; paid: T[] } {
  const charges: T[] = [];
  const paid: T[] = [];
  for (const line of linesNewest) {
    const bucket = lineBucket(line, bounds);
    if (bucket === 'charges') charges.push(line);
    else if (bucket === 'paid') paid.push(line);
  }
  return { charges, paid };
}

/**
 * Previous cycle due for paid/charge split.
 * cyclesNewestFirst: open first, then closed newest → oldest.
 */
export function prevDueIsoForCycle(
  cyclesNewestFirst: readonly {
    isOpen: boolean;
    periodEndIso: string;
    dueDateIso: string;
  }[],
  cyclePeriodEndIso: string,
  isOpen = false,
): string | null {
  const closed = cyclesNewestFirst.filter((c) => !c.isOpen);
  if (isOpen) return closed[0]?.dueDateIso ?? null;
  const idx = closed.findIndex((c) => c.periodEndIso === cyclePeriodEndIso);
  if (idx < 0) return null;
  return closed[idx + 1]?.dueDateIso ?? null;
}
