/**
 * Cashback % suggestions for Add / Edit: which nominal rates were used on
 * this account × category × subcategory × payee, and whether one rate is 100%.
 * Pure — no SQLite / React. Callers list spends; UI does not re-sum.
 */

import { roundHalfAwayFromZero } from '@/domain/money';

export type CashbackSuggestSpend = {
  accountId: string;
  categoryId: string | null;
  subcategoryId: string | null;
  payeeId: string | null;
  /** Stored rate in basis points. `null` = no rate (`cashback_rate_set` off). */
  percentBp: number | null;
};

export type CashbackSuggestMatch = {
  accountId: string;
  categoryId: string | null;
  subcategoryId: string | null;
  payeeId: string | null;
};

export type CashbackSuggestPill = {
  percentBp: number;
  usageSharePct: number;
};

export type CashbackSuggestResult = {
  pills: CashbackSuggestPill[];
  autoFillPercentBp: number | null;
};

function emptyResult(): CashbackSuggestResult {
  return { pills: [], autoFillPercentBp: null };
}

function matchesRow(
  row: CashbackSuggestSpend,
  match: CashbackSuggestMatch,
): boolean {
  return (
    row.accountId === match.accountId &&
    row.categoryId === match.categoryId &&
    row.subcategoryId === match.subcategoryId &&
    row.payeeId === match.payeeId
  );
}

/**
 * Usage share is of **all** matching spends (no-rate in the denominator).
 * No-rate is never a pill. Stored 0% is. Auto-fill only when every matching
 * spend used the same stored rate.
 */
export function suggestCashbackPercents(
  spends: readonly CashbackSuggestSpend[],
  match: CashbackSuggestMatch,
): CashbackSuggestResult {
  if (match.categoryId == null || match.categoryId === '') {
    return emptyResult();
  }

  const matching = spends.filter((row) => matchesRow(row, match));
  const total = matching.length;
  if (total === 0) return emptyResult();

  const counts = new Map<number, number>();
  let rated = 0;
  for (const row of matching) {
    if (row.percentBp == null) continue;
    rated += 1;
    counts.set(row.percentBp, (counts.get(row.percentBp) ?? 0) + 1);
  }

  const pills = [...counts.entries()]
    .map(([percentBp, count]) => ({
      percentBp,
      usageSharePct: roundHalfAwayFromZero((count / total) * 100),
    }))
    .sort((a, b) => {
      if (b.usageSharePct !== a.usageSharePct) {
        return b.usageSharePct - a.usageSharePct;
      }
      return b.percentBp - a.percentBp;
    });

  const autoFillPercentBp =
    pills.length === 1 && rated === total ? pills[0]!.percentBp : null;

  return { pills, autoFillPercentBp };
}
