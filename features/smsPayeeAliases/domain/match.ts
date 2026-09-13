/**
 * Exact-phrase SMS match: trim ends of the needle, keep inner spaces,
 * ignore capitals, whole-word/phrase boundaries (APL ≠ MAPLO).
 *
 * Boundary assumption: the word-char class is ASCII `[a-z0-9_]` (same as
 * SMS mappings `bodyHasTerm`). Non-Latin scripts (e.g. Devanagari in Hindi
 * bank SMS) have no word chars in this class, so a non-Latin alias matches
 * wherever its exact text appears, regardless of neighbouring letters.
 * Latin aliases keep strict whole-word behaviour in any script context.
 */

import { trimPhraseEnds } from './normalize';

/** Same word-char class as SMS mappings (`bodyHasTerm`). */
const WORD_CHAR_RE = /[a-z0-9_]/i;

function isWordChar(ch: string | undefined): boolean {
  return ch ? WORD_CHAR_RE.test(ch) : false;
}

/** True when `phrase` appears as a whole token/phrase in `body`. */
export function bodyHasExactPhrase(
  body: string | null | undefined,
  phrase: string,
): boolean {
  const hay = String(body ?? '').toLowerCase();
  const needle = trimPhraseEnds(phrase).toLowerCase();
  if (!needle) return false;

  let from = 0;
  while (from < hay.length) {
    const idx = hay.indexOf(needle, from);
    if (idx < 0) return false;
    const before = idx === 0 || !isWordChar(hay[idx - 1]);
    const after =
      idx + needle.length >= hay.length ||
      !isWordChar(hay[idx + needle.length]);
    if (before && after) return true;
    from = idx + 1;
  }
  return false;
}
