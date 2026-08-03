/**
 * Account current balance — deepens in place over the running-balance engine.
 * PRD §9.3 / ticket 05. Never a stored source of truth.
 *
 * One cash-flow polarity for all account types (see runningBalance.ts).
 */

import { assertIntegerMinor } from './minorUnits';
import {
  computeRunningBalances,
  type LedgerDeltaInput,
} from './runningBalance';

/**
 * Current balance in minor units for one account.
 *
 * Prefer this signature (honest inputs). Pass every ledger row that may touch
 * the account; the engine ignores rows that do not apply.
 *
 * @param openingBalanceMinor Opening balance at as-of (cash-flow sign)
 * @param deltas Ledger rows (domain shape)
 * @param accountId Account whose balance to compute
 */
export function currentBalanceMinor(
  openingBalanceMinor: number,
  deltas: readonly LedgerDeltaInput[],
  accountId: string,
): number {
  assertIntegerMinor(openingBalanceMinor);
  return computeRunningBalances(
    openingBalanceMinor,
    accountId,
    deltas,
  ).currentBalanceMinor;
}
