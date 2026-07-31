/** UI colour roles for signed money amounts. */

export type MoneyColorRole = 'positive' | 'negative' | 'zero';

export function moneyColorRoleForMinor(minor: number): MoneyColorRole {
  if (minor > 0) return 'positive';
  if (minor < 0) return 'negative';
  return 'zero';
}

/** Ledger signed deltas — zero is neutral; non-zero is signed. */
export function moneyColorRoleForSigned(minor: number): MoneyColorRole {
  if (minor === 0) return 'zero';
  return minor > 0 ? 'positive' : 'negative';
}
