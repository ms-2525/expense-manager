/**
 * Credit-card statement cycle partition shared by the statement landing and
 * its full-page drill transaction list.
 */

import {
  partitionStatementLines,
  prevDueIsoForCycle,
  type CreditCardCycleSnapshot,
} from '@/domain/creditCardStatus';
import type { AccountLedgerLine } from '@/storage/local';

export function statementActivityEndIso(
  cycle: { isOpen: boolean; periodEndIso: string },
  todayIso: string,
): string {
  if (!cycle.isOpen) return cycle.periodEndIso;
  return todayIso < cycle.periodEndIso ? todayIso : cycle.periodEndIso;
}

export function partitionStatementForCycle(args: {
  allLinesNewest: readonly AccountLedgerLine[];
  accountId: string;
  cycle: CreditCardCycleSnapshot;
  cycles: readonly CreditCardCycleSnapshot[];
  todayIso: string;
}): { charges: AccountLedgerLine[]; paid: AccountLedgerLine[] } {
  const { allLinesNewest, accountId, cycle, cycles, todayIso } = args;
  return partitionStatementLines(
    allLinesNewest as AccountLedgerLine[],
    {
      accountId,
      periodStartIso: cycle.periodStartIso,
      activityEndIso: statementActivityEndIso(cycle, todayIso),
      closeIso: cycle.periodEndIso,
      dueIso: cycle.dueDateIso,
      prevDueIso: prevDueIsoForCycle(
        cycles,
        cycle.periodEndIso,
        cycle.isOpen,
      ),
      isOpen: cycle.isOpen,
    },
  );
}
