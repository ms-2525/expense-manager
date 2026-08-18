/**
 * Empty-state copy for Search. Search loads the full history — do not
 * mention a newest-N window or Load next here.
 */

export function searchEmptyBody(options: {
  hasQueryOrFilters: boolean;
}): string {
  if (options.hasQueryOrFilters) {
    return 'Try different notes, T-id, or clear filters.';
  }
  return 'Search matches remarks and transaction ids (words in any order). Use filters for the rest.';
}
