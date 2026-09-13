/**
 * Match language for SMS mappings (prototype behaviour, locked).
 *
 *   parse: (word) or (word+word); groups comma-separated
 *   AND = every term in a group is a whole-token match in the body
 *   OR  = any group matching is enough
 *   overlap: one group's term set is equal to, or a subset of, the other
 *     (swiggy) overlaps (swiggy+upi)
 *     (swiggy+upi) does not overlap (swiggy+neft)
 *   winning rule: among live mappings that match, the matching group with
 *   the most terms wins (ties keep storage order — first wins).
 */

import type {
  ParsedMatchExpression,
  SmsMapping,
  SmsMappingFill,
} from './types';

/** Shown when the owner types match text that does not parse. */
export const MATCH_FORMAT_ERROR =
  'Use (word) or (word+word), groups separated by commas. Example: (swiggy+upi), (zomato)';

/** A term inside `( … )` — letters/digits first, then `._@-` allowed. */
export const MATCH_TERM_RE = /^[a-z0-9][a-z0-9._@-]*$/i;

/** A character that keeps a term glued to a longer word. */
const WORD_CHAR_RE = /[a-z0-9_]/i;

const GROUP_RE = /\(([^)]*)\)/g;

export function parseMatchExpression(raw: string): ParsedMatchExpression {
  const text = String(raw ?? '').trim();
  if (!text || !text.includes('(') || !text.includes(')')) {
    return { ok: false, groups: [], error: MATCH_FORMAT_ERROR };
  }

  const groups: string[][] = [];
  GROUP_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  let last = 0;
  while ((match = GROUP_RE.exec(text))) {
    const between = text.slice(last, match.index).trim();
    if (last === 0) {
      if (between) return { ok: false, groups: [], error: MATCH_FORMAT_ERROR };
    } else if (between !== ',') {
      return { ok: false, groups: [], error: MATCH_FORMAT_ERROR };
    }

    const inner = match[1]!.trim();
    if (!inner) return { ok: false, groups: [], error: MATCH_FORMAT_ERROR };

    const parts = inner.split('+').map((part) => part.trim());
    if (parts.length === 0 || parts.some((part) => !part)) {
      return { ok: false, groups: [], error: MATCH_FORMAT_ERROR };
    }
    if (parts.some((part) => !MATCH_TERM_RE.test(part))) {
      return { ok: false, groups: [], error: MATCH_FORMAT_ERROR };
    }

    groups.push(parts.map((part) => part.toLowerCase()));
    last = match.index + match[0].length;
  }

  if (groups.length === 0 || text.slice(last).trim()) {
    return { ok: false, groups: [], error: MATCH_FORMAT_ERROR };
  }
  return { ok: true, groups, error: null };
}

export function formatMatchExpression(
  groups: ReadonlyArray<ReadonlyArray<string>>,
): string {
  return groups.map((group) => `(${group.join('+')})`).join(', ');
}

function isWordChar(ch: string | undefined): boolean {
  return ch ? WORD_CHAR_RE.test(ch) : false;
}

/** True when `term` appears as a whole token anywhere in `body`. */
export function bodyHasTerm(
  body: string | null | undefined,
  term: string,
): boolean {
  const hay = String(body ?? '').toLowerCase();
  const needle = term.toLowerCase();
  if (!needle) return false;

  let from = 0;
  while (from < hay.length) {
    const idx = hay.indexOf(needle, from);
    if (idx < 0) return false;
    const before = idx === 0 || !isWordChar(hay[idx - 1]);
    const after =
      idx + needle.length >= hay.length || !isWordChar(hay[idx + needle.length]);
    if (before && after) return true;
    from = idx + 1;
  }
  return false;
}

export function groupMatchesBody(
  group: ReadonlyArray<string>,
  body: string | null | undefined,
): boolean {
  return group.every((term) => bodyHasTerm(body, term));
}

/** Longest fully-matching group size, 0 when the expression does not match. */
export function matchingGroupSize(
  parsed: ParsedMatchExpression,
  body: string | null | undefined,
): number {
  if (!parsed.ok) return 0;
  let best = 0;
  for (const group of parsed.groups) {
    if (group.length > best && groupMatchesBody(group, body)) best = group.length;
  }
  return best;
}

function termSet(group: ReadonlyArray<string>): Set<string> {
  return new Set(group.map((term) => term.toLowerCase()));
}

function isSubset(small: ReadonlySet<string>, big: ReadonlySet<string>): boolean {
  if (small.size === 0) return false;
  for (const value of small) {
    if (!big.has(value)) return false;
  }
  return true;
}

/** True when one group is the same as, or fully inside, the other. */
export function matchGroupsOverlap(
  a: ReadonlyArray<string>,
  b: ReadonlyArray<string>,
): boolean {
  const setA = termSet(a);
  const setB = termSet(b);
  return isSubset(setA, setB) || isSubset(setB, setA);
}

export function matchExpressionsOverlap(
  left: ParsedMatchExpression,
  right: ParsedMatchExpression,
): boolean {
  if (!left.ok || !right.ok) return false;
  for (const groupA of left.groups) {
    for (const groupB of right.groups) {
      if (matchGroupsOverlap(groupA, groupB)) return true;
    }
  }
  return false;
}

/**
 * The first live mapping whose match text overlaps `matchText`
 * (skips `exceptId` so an edit does not conflict with itself).
 */
export function findOverlappingMapping(
  matchText: string,
  mappings: ReadonlyArray<SmsMapping>,
  exceptId?: string | null,
): SmsMapping | null {
  const parsed = parseMatchExpression(matchText);
  if (!parsed.ok) return null;
  for (const mapping of mappings) {
    if (exceptId && mapping.id === exceptId) continue;
    if (
      matchExpressionsOverlap(parsed, parseMatchExpression(mapping.match))
    ) {
      return mapping;
    }
  }
  return null;
}

/** Short form error naming the live mapping the new one collides with. */
export function overlapErrorMessage(mapping: SmsMapping): string {
  return `Overlaps live mapping ${mapping.match}. Unique groups like (swiggy+upi) and (swiggy+neft) are OK. A lone word cannot sit next to a tighter group of the same word.`;
}

/** True when a live mapping covers a lone analysed word. */
export function mappingMatchesWord(word: string, mapping: SmsMapping): boolean {
  const lone: ParsedMatchExpression = { ok: true, groups: [[word]], error: null };
  return matchExpressionsOverlap(lone, parseMatchExpression(mapping.match));
}

/** Among live mappings that match `body`, the group with the most terms wins. */
export function pickWinningMapping(
  mappings: ReadonlyArray<SmsMapping>,
  body: string | null | undefined,
): SmsMapping | null {
  let best: SmsMapping | null = null;
  let bestSize = 0;
  for (const mapping of mappings) {
    const size = matchingGroupSize(parseMatchExpression(mapping.match), body);
    if (size > bestSize) {
      best = mapping;
      bestSize = size;
    }
  }
  return best;
}

export function emptySmsMappingFill(): SmsMappingFill {
  return { categoryId: null, subcategoryId: null, payeeId: null };
}

/**
 * Winning fill for an incoming SMS body. Only fields set on the winning
 * mapping are filled; transfers and no-match bodies stay empty.
 */
export function applyMappingsToBody(
  mappings: ReadonlyArray<SmsMapping>,
  body: string | null | undefined,
  options?: { isTransfer?: boolean },
): { mapping: SmsMapping | null; fill: SmsMappingFill } {
  if (options?.isTransfer) {
    return { mapping: null, fill: emptySmsMappingFill() };
  }
  const mapping = pickWinningMapping(mappings, body);
  if (!mapping) return { mapping: null, fill: emptySmsMappingFill() };
  return {
    mapping,
    fill: {
      categoryId: mapping.categoryId ?? null,
      subcategoryId: mapping.categoryId ? (mapping.subcategoryId ?? null) : null,
      payeeId: mapping.payeeId ?? null,
    },
  };
}
