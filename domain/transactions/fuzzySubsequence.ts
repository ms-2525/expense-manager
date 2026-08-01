/**
 * Case-insensitive fuzzy subsequence match (ticket 08a).
 * Query characters must appear in order in the haystack; not necessarily contiguous.
 * Pure — no I/O.
 */

/** True when every query char appears in order in haystack (case-insensitive). */
export function isFuzzySubsequenceMatch(
  rawQuery: string,
  rawHaystack: string | null | undefined,
): boolean {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return true;
  if (rawHaystack == null || rawHaystack === '') return false;

  const hay = rawHaystack.toLowerCase();
  let qi = 0;
  for (let i = 0; i < hay.length && qi < query.length; i += 1) {
    if (hay[i] === query[qi]) qi += 1;
  }
  return qi === query.length;
}
