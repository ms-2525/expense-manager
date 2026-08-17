/**
 * SMS amount extraction (PRD §6.2).
 *
 * Currency chips (INR / ₹ / Rs / …) are the only amount helpers — not
 * "no.", "A/c", or other words.
 *
 * 1. Use the **first** helper in the SMS (earliest; same start → longer chip,
 *    so `Rs.` wins over `Rs`).
 * 2. Scan ±MARKER_WINDOW_CHARS around that helper only.
 * 3. Take the closest full number. Equal distance → after the helper
 *    (`INR 42,000`, not `A/c 0111074 INR`).
 *
 * Later helpers (Avl Bal / limit) are ignored. If no number sits in the
 * first-helper window, fall back to the largest number only when a currency
 * marker exists somewhere in the body.
 */

import { displayToMinor } from '@/domain/money/minorUnits';

import { bodyContainsKeyword, findKeywordIndices } from './keywordGate';

const AMOUNT_PATTERN =
  /(?:^|[^\d])(\d{1,3}(?:,\d{2,3})*(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)(?:[^\d]|$)/g;

/** Characters to scan on each side of a currency marker (INR / ₹ / Rs / …). */
const MARKER_WINDOW_CHARS = 24;

function parseAmountToken(token: string): number | null {
  const cleaned = token.replace(/,/g, '');
  try {
    return displayToMinor(cleaned);
  } catch {
    return null;
  }
}

/** Index of the captured amount inside a regex match (skips the non-digit prefix). */
function amountTokenIndex(match: RegExpExecArray): number {
  const token = match[1] ?? '';
  const inner = match[0].indexOf(token);
  return match.index + (inner >= 0 ? inner : 0);
}

/** Gap in characters between [startA, endA) and [startB, endB). Overlap → 0. */
function spanGap(
  startA: number,
  endA: number,
  startB: number,
  endB: number,
): number {
  if (endA <= startB) return startB - endA;
  if (endB <= startA) return startA - endB;
  return 0;
}

type AmountHit = {
  minor: number;
  index: number;
  distance: number;
  afterMarker: boolean;
};

function isBetterAmountHit(candidate: AmountHit, best: AmountHit): boolean {
  if (candidate.distance !== best.distance) {
    return candidate.distance < best.distance;
  }
  if (candidate.afterMarker !== best.afterMarker) {
    return candidate.afterMarker;
  }
  return candidate.index < best.index;
}

/** Primary transaction amount, or null when none is reliable. */
export function extractAmountMinor(
  body: string,
  currencyKeywords: readonly string[],
): number | null {
  const markers =
    currencyKeywords.length > 0
      ? currencyKeywords
      : ['INR', '₹', 'Rs', 'Rs.', 'rupees'];

  const firstHelper = findFirstCurrencyHelper(body, markers);
  let best: AmountHit | null = null;

  if (firstHelper) {
    const { start: markerStart, end: markerEnd } = firstHelper;
    const windowStart = Math.max(0, markerStart - MARKER_WINDOW_CHARS);
    const windowEnd = Math.min(body.length, markerEnd + MARKER_WINDOW_CHARS);
    const window = body.slice(windowStart, windowEnd);
    AMOUNT_PATTERN.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = AMOUNT_PATTERN.exec(window)) !== null) {
      const token = match[1];
      if (!token) continue;
      const minor = parseAmountToken(token);
      if (minor === null || minor <= 0) continue;
      const index = windowStart + amountTokenIndex(match);
      const amountEnd = index + token.length;
      const distance = spanGap(index, amountEnd, markerStart, markerEnd);
      const afterMarker = index >= markerEnd;
      const hit: AmountHit = { minor, index, distance, afterMarker };
      if (!best || isBetterAmountHit(hit, best)) {
        best = hit;
      }
    }
  }

  if (best) return best.minor;

  // Fallback: largest plausible amount in the message when no marker window hit.
  AMOUNT_PATTERN.lastIndex = 0;
  let fallback: number | null = null;
  let match: RegExpExecArray | null;
  while ((match = AMOUNT_PATTERN.exec(body)) !== null) {
    const minor = parseAmountToken(match[1]);
    if (minor !== null && minor > 0) {
      if (fallback === null || minor > fallback) {
        fallback = minor;
      }
    }
  }

  // Require at least one currency marker somewhere when using fallback.
  if (fallback !== null && bodyMatchesAnyCurrency(body, markers)) {
    return fallback;
  }

  return null;
}

function findFirstCurrencyHelper(
  body: string,
  markers: readonly string[],
): { start: number; end: number } | null {
  let first: { start: number; end: number } | null = null;
  for (const marker of markers) {
    for (const start of findKeywordIndices(body, marker)) {
      const end = start + marker.length;
      if (
        !first ||
        start < first.start ||
        (start === first.start && end > first.end)
      ) {
        first = { start, end };
      }
    }
  }
  return first;
}

function bodyMatchesAnyCurrency(
  body: string,
  markers: readonly string[],
): boolean {
  return markers.some((m) => bodyContainsKeyword(body, m));
}
