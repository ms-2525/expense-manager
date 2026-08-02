/**
 * Past-notes suggestion matching (same fuzzy brain as transaction search).
 * Pure — no I/O.
 */

import { isFuzzySubsequenceMatch } from './fuzzySubsequence';

/** Max rows shown in the Remarks suggestion list. */
export const NOTE_SUGGESTION_LIST_LIMIT = 8;

/**
 * Filter past notes by fuzzy subsequence; case-insensitive dedupe; preserve order.
 * Returns [] until `minChars` (default 1).
 */
export function filterNoteSuggestions(
  query: string,
  pastNotes: readonly string[],
  minChars = 1,
  limit = NOTE_SUGGESTION_LIST_LIMIT,
): string[] {
  const q = query.trim();
  if (q.length < minChars) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const note of pastNotes) {
    if (!isFuzzySubsequenceMatch(q, note)) continue;
    const key = note.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(note);
    if (out.length >= limit) break;
  }
  return out;
}
