/**
 * Remaining spendable above a protected floor (non-card accounts).
 * Pure domain — no React / SQLite.
 *
 * Balance 5,000 with floor 2,500 → 2,500 left.
 * Balance 1,000 with floor 2,500 → 0 left, 1,500 short (never negative).
 */

export type RemainingAboveMinimum = {
  /** Spendable above the floor — floored at 0, never negative. */
  remainingMinor: number;
  /** Shortfall below the floor — 0 when the balance covers it. */
  shortfallMinor: number;
};

export function remainingAboveMinimumMinor(
  balanceMinor: number,
  minimumMinor: number,
): RemainingAboveMinimum {
  const diff = balanceMinor - minimumMinor;
  if (diff >= 0) return { remainingMinor: diff, shortfallMinor: 0 };
  return { remainingMinor: 0, shortfallMinor: -diff };
}
