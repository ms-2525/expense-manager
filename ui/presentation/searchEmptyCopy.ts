/**
 * Empty-state copy for Search. Search loads the full history — do not
 * mention a newest-N window or Load next here.
 */

import { formatGroupedCount } from '@/ui/components/CountCell';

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
}): string {
  const n = formatGroupedCount(options.matchCount);
  if (!options.hasQueryOrFilters) {
    return options.matchCount === 1 ? `${n} transaction` : `${n} transactions`;
  }
  return options.matchCount === 1 ? `${n} match` : `${n} matches`;
}
