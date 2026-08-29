/**
 * Empty-state copy for Search. Search loads the full history — do not
 * mention a newest-N window or Load next here.
 */

import { formatGroupedCount, type AmountDisplayFormat } from '@/domain/money';

export function searchEmptyBody(options: {
  hasQueryOrFilters: boolean;
}): string {
  if (options.hasQueryOrFilters) {
    return 'Try different notes, T-id, or clear filters.';
  }
  return 'Search matches remarks and transaction ids (words in any order). Use filters for the rest.';
}

/** Caption centered under the search field (above filter chips) — total when idle, matches when query/filters. */
export function searchResultCountLabel(options: {
  matchCount: number;
  hasQueryOrFilters: boolean;
  amountDisplayFormat: AmountDisplayFormat;
}): string {
  const n = formatGroupedCount(
    options.matchCount,
    options.amountDisplayFormat,
  );
  if (!options.hasQueryOrFilters) {
    return options.matchCount === 1 ? `${n} transaction` : `${n} transactions`;
  }
  return options.matchCount === 1 ? `${n} match` : `${n} matches`;
}

/** Flow totals under the count — hide on an empty list (0 matches / 0 transactions). */
export function searchResultTotalsVisible(matchCount: number): boolean {
  return matchCount > 0;
}
