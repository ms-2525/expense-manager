/**
 * Freemium remaining-create checks (PRD §15 / ticket 12).
 * Pure rules only — storage owns the stub async allowance reader.
 */

export type CreateAllowance = {
  /**
   * How many new transaction rows may still be created.
   * `null` = unlimited (stub / subscribed / limits disabled).
   */
  remaining: number | null;
};

/** Pure check: block when remaining is a finite number &lt; needed. */
export function freemiumBlocksCreate(
  needed: number,
  remaining: number | null,
): boolean {
  if (remaining == null) return false;
  return needed > remaining;
}
