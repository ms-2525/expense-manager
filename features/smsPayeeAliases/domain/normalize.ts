/**
 * Trim start/end only. Capitals ignored for uniqueness / match.
 * Inner spaces are kept (`Amazon Pay` ≠ `Amazon  Pay`).
 */

export function trimPhraseEnds(raw: string): string {
  return String(raw ?? '').trim();
}

/** Unique-pool key: trimmed ends + lower case; inner spaces kept. */
export function phraseUniqueKey(raw: string): string {
  return trimPhraseEnds(raw).toLowerCase();
}
