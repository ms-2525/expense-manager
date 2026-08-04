/**
 * Shared free-text search match (all search boxes).
 *
 * Option A1: space-separated tokens, every token must appear as a
 * case-insensitive continuous substring; token order does not matter.
 * Pure — no I/O.
 *
 * Examples (haystack `150times daily`):
 * - `daily 150` → true
 * - `150 daily` → true
 * - `dia 150` → false (`dia` is not a continuous chunk)
 */

/** Lowercased non-empty tokens; collapses extra spaces. */
export function splitSearchTokens(rawQuery: string): string[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return [];
  return q.split(/\s+/).filter(Boolean);
}

/**
 * True when every query token appears as a continuous substring in haystack
 * (case-insensitive). Empty / whitespace-only query matches anything.
 */
export function matchesSearchQuery(
  rawQuery: string,
  rawHaystack: string | null | undefined,
): boolean {
  const tokens = splitSearchTokens(rawQuery);
  if (tokens.length === 0) return true;
  if (rawHaystack == null || rawHaystack === '') return false;

  const hay = rawHaystack.toLowerCase();
  return tokens.every((t) => hay.includes(t));
}

/**
 * True when every query token appears in at least one field
 * (case-insensitive continuous substring). Empty query matches.
 */
export function matchesSearchQueryInFields(
  rawQuery: string,
  fields: ReadonlyArray<string | null | undefined>,
): boolean {
  const tokens = splitSearchTokens(rawQuery);
  if (tokens.length === 0) return true;

  const hays = fields
    .filter((f): f is string => f != null && f !== '')
    .map((f) => f.toLowerCase());
  if (hays.length === 0) return false;

  return tokens.every((t) => hays.some((h) => h.includes(t)));
}

/**
 * @deprecated Prefer `matchesSearchQuery`. Same A1 token behavior.
 * Kept so older call sites / exports keep working.
 */
export function isFuzzySubsequenceMatch(
  rawQuery: string,
  rawHaystack: string | null | undefined,
): boolean {
  return matchesSearchQuery(rawQuery, rawHaystack);
}
