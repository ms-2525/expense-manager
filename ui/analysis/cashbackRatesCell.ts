/**
 * Tap payload for a cashback-rates cell (one % line).
 */

export type CashbackRatesCellPress = {
  accountIds: readonly string[];
  accountName: string;
  percentBp: number | null;
  dimension: 'category' | 'payee';
  categoryId: string | null;
  categoryName: string | null;
  subcategoryId: string | null;
  subcategoryName: string | null;
  payeeId: string | null;
  payeeName: string | null;
};
