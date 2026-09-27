/**
 * Remaining credit for an account-ledger header.
 * Pure domain — no React / SQLite.
 *
 * The ledger header balance is signed cash-flow display (debt negative).
 * In words: Remaining = Limit − Owed. In code: `limit + headerBalance`
 * because owe shows as negative (50,000 + (−12,000) = 38,000).
 * Same result as Cards hub Avail (`limit − outstanding` with
 * `outstanding = −headerBalance`).
 */

/** Null when there is no limit or no header balance to derive from. */
export function availableCreditMinorForLedger(
  limitMinor: number | null | undefined,
  headerBalanceMinor: number | null | undefined,
): number | null {
  if (limitMinor == null || headerBalanceMinor == null) return null;
  return limitMinor + headerBalanceMinor;
}
