/**
 * Account balance for ticket 03: opening only when no transactions.
 * Full running-balance engine arrives in ticket 05.
 */

import { assertIntegerMinor } from './minorUnits';

/**
 * Current balance in minor units.
 * With zero transactions → opening balance.
 * With transactions → not implemented yet (ticket 05).
 */
export function currentBalanceMinor(
  openingBalanceMinor: number,
  transactionCount: number,
): number {
  assertIntegerMinor(openingBalanceMinor);
  if (!Number.isInteger(transactionCount) || transactionCount < 0) {
    throw new Error(
      `transactionCount must be a non-negative integer; got ${transactionCount}`,
    );
  }
  if (transactionCount === 0) {
    return openingBalanceMinor;
  }
  throw new Error(
    'Transaction-aware running balance is not implemented yet (ticket 05)',
  );
}
