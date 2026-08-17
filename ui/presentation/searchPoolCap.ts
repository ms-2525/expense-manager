/**
 * Copy for the global search pool cap (browse + link).
 * Account-scoped search has no cap — do not show this banner there.
 */

export function searchPoolCapBannerText(shownCount: number): string {
  const n = Math.max(0, shownCount);
  return `Showing newest ${n}. Load next to search older transactions.`;
}

export function searchPoolEmptyBody(options: {
  hasQueryOrFilters: boolean;
  poolHasMore: boolean;
}): string {
  if (options.hasQueryOrFilters) {
    return options.poolHasMore
      ? 'Try different notes, T-id, or load older transactions.'
      : 'Try different notes, T-id, or clear filters.';
  }
  return options.poolHasMore
    ? 'Search matches remarks and transaction ids (words in any order). Use filters for the rest. Older transactions need Load next.'
    : 'Search matches remarks and transaction ids (words in any order). Use filters for the rest.';
}
