/**
 * Balance of one account on a calendar day.
 * Same engine as the account screen: opening plus every transaction on or
 * before that day. Callers do not add a second sum.
 */

import { assertIsoDate } from '@/domain/dates';

import { currentBalanceMinor } from './currentBalance';
import type { LedgerDeltaInput } from './runningBalance';

export function balanceMinorThroughDate(
  openingBalanceMinor: number,
  deltas: readonly LedgerDeltaInput[],
  accountId: string,
  throughIso: string,
): number {
  const through = assertIsoDate(throughIso);
  return currentBalanceMinor(
    openingBalanceMinor,
    deltas.filter((row) => row.transactionDate <= through),
    accountId,
  );
}
