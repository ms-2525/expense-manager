/**
 * Account current balance — deepens in place over the running-balance engine.
 * PRD §9.3 / ticket 05. Never a stored source of truth.
 */

import { assertIntegerMinor } from './minorUnits';
import {
  computeRunningBalances,
  type AccountMoneyKind,
  type LedgerDeltaInput,
} from './runningBalance';

/**
 * Current balance in minor units for one account.
 *
 * Prefer this signature (honest inputs). Pass every ledger row that may touch
 * the account; the engine ignores rows that do not apply.
 *
 * @param openingBalanceMinor Opening / outstanding at as-of
 * @param deltas Ledger rows (domain shape)
 * @param accountId Account whose balance to compute
 * @param accountKind asset | credit_card
 */
export function currentBalanceMinor(
  openingBalanceMinor: number,
  deltas: readonly LedgerDeltaInput[],
  accountId: string,
  accountKind: AccountMoneyKind,
): number {
  assertIntegerMinor(openingBalanceMinor);
  return computeRunningBalances(
    openingBalanceMinor,
    accountId,
    accountKind,
    deltas,
  ).currentBalanceMinor;
}

/**
 * Map account.isCreditCard → domain money kind.
 * Blank / unknown types are treated as asset.
 */
export function accountMoneyKind(isCreditCard: boolean): AccountMoneyKind {
  return isCreditCard ? 'credit_card' : 'asset';
}

/**
 * Balance for **display** color and sign (Home cards, summary widgets).
 *
 * Domain storage (§9.3) keeps credit-card **outstanding as positive** for the
 * running-balance engine. For UI, liability is shown as a **negative** amount
 * so debt is red with a minus — not green wealth (positive).
 *
 * | Domain (card) | Display |
 * |---------------|---------|
 * | +12,000 outstanding | −12,000 (red) |
 * | −500 overpaid credit | +500 (green) |
 * | Asset balances | unchanged |
 */
export function accountBalanceDisplayMinor(
  balanceMinor: number,
  isCreditCard: boolean,
): number {
  assertIntegerMinor(balanceMinor);
  return isCreditCard ? -balanceMinor : balanceMinor;
}
