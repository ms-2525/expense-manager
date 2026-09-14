/**
 * Tap payload for a cashback-rates cell (one % line).
 */

export type CashbackRatesCellPress = {
  accountIds: readonly string[];
  accountName: string;
  percentBp: number | null;
  /** Exact pair tap — with `percentBp`, the cell's point value. */
  rewardPointValuePaise?: number;
  /** Blank % only (card statement doorway). */
  noRateOnly?: boolean;
  dimension: 'category' | 'payee';
  categoryId: string | null;
  categoryName: string | null;
  subcategoryId: string | null;
  subcategoryName: string | null;
  payeeId: string | null;
  payeeName: string | null;
  paymentModeId: string | null;
  paymentModeName: string | null;
};
