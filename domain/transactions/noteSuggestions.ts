/**
 * Past-notes suggestion matching (same search brain as transaction search).
 * Ranked so the best match for what the user typed surfaces first.
 * Pure — no I/O.
 */

import { matchesSearchQuery } from './fuzzySubsequence';

/** Max rows shown in the Remarks suggestion list (best matches first). */
export const NOTE_SUGGESTION_LIST_LIMIT = 10;

/**
 * Higher = better match. Used only for ordering; 0 means no match.
 *
 * Tiers (user expects prefix/"starts with" before buried phrase matches):
 * 1. Exact (case-insensitive)
 * 2. Prefix — note starts with full query
 * 3. Word-boundary — full query starts at a word boundary
 * 4. Contiguous substring of full query anywhere
 * 5. Token match any order (same A1 brain as search; e.g. `cream ice` → Ice Cream)
 */
export function noteSuggestionMatchRank(
  rawQuery: string,
  rawNote: string,
): number {
  const q = rawQuery.trim().toLowerCase();
  const n = rawNote.trim().toLowerCase();
  if (!q || !n) return 0;

  if (n === q) return 500;

  if (n.startsWith(q)) {
    // Prefer shorter remaining tail among prefixes (closer to exact).
    return 400 + Math.max(0, 50 - (n.length - q.length));
  }

  // Word boundary: char before match is not alphanumeric.
  const idx = n.indexOf(q);
  if (idx > 0) {
    const prev = n[idx - 1];
    const atWord =
      prev === ' ' ||
      prev === '-' ||
      prev === '/' ||
      prev === '_' ||
      prev === ':' ||
      prev === ',' ||
      prev === '.' ||
      prev === '(' ||
      prev === '[';
    if (atWord) {
      // Earlier word-boundary hits rank slightly higher.
      return 300 - Math.min(idx, 50);
    }
    // Contiguous substring mid-token.
    return 200 - Math.min(idx, 50);
  }

  // Multi-word any-order (or tokens that only appear as separate chunks).
  if (matchesSearchQuery(q, n)) {
    return 150;
  }

  return 0;
}

/**
 * Filter past notes; rank best match first.
 * Notes are trimmed; case-insensitive + lead/trail-space variants are one option
 * ("ice cream", " ice cream ", "   ice cream    " → one row).
 * Within the same rank tier, preserves `pastNotes` order (newest first).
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
  const scored: { note: string; rank: number; order: number }[] = [];

  for (let i = 0; i < pastNotes.length; i += 1) {
    const note = pastNotes[i].trim();
    if (!note) continue;
    const key = note.toLowerCase();
    if (seen.has(key)) continue;
    const rank = noteSuggestionMatchRank(q, note);
    if (rank <= 0) continue;
    seen.add(key);
    scored.push({ note, rank, order: i });
  }

  scored.sort((a, b) => {
    if (b.rank !== a.rank) return b.rank - a.rank;
    return a.order - b.order;
  });

  return scored.slice(0, limit).map((s) => s.note);
}

/**
 * Panel above the Remarks input: best match sits nearest the field (list bottom).
 * Reverses {@link filterNoteSuggestions} output without re-sorting tiers.
 */
export function noteSuggestionsForAboveInputPanel(
  rankedBestFirst: readonly string[],
): string[] {
  return [...rankedBestFirst].reverse();
}
