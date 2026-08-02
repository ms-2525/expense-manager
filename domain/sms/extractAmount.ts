import { displayToMinor } from '@/domain/money/minorUnits';

import { bodyContainsKeyword, findKeywordIndices } from './keywordGate';

const AMOUNT_PATTERN =
  /(?:^|[^\d])(\d{1,3}(?:,\d{2,3})*(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)(?:[^\d]|$)/g;

function parseAmountToken(token: string): number | null {
  const cleaned = token.replace(/,/g, '');
  try {
    return displayToMinor(cleaned);
  } catch {
    return null;
  }
}

/**
 * Extract primary transaction amount from SMS body using currency markers.
 * Returns null when no reliable amount found (PRD §6.2).
 */
export function extractAmountMinor(
  body: string,
  currencyKeywords: readonly string[],
): number | null {
  const markers =
    currencyKeywords.length > 0
      ? currencyKeywords
      : ['INR', '₹', 'Rs', 'Rs.', 'rupees'];

  let best: { minor: number; index: number } | null = null;

  for (const marker of markers) {
    for (const idx of findKeywordIndices(body, marker)) {
      const windowStart = Math.max(0, idx - 24);
      const windowEnd = Math.min(body.length, idx + marker.length + 24);
      const window = body.slice(windowStart, windowEnd);
      AMOUNT_PATTERN.lastIndex = 0;
      let match: RegExpExecArray | null;
      while ((match = AMOUNT_PATTERN.exec(window)) !== null) {
        const minor = parseAmountToken(match[1]);
        if (minor !== null && minor > 0) {
          const absoluteIndex = windowStart + match.index;
          if (!best || absoluteIndex < best.index) {
            best = { minor, index: absoluteIndex };
          }
        }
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

function bodyMatchesAnyCurrency(
  body: string,
  markers: readonly string[],
): boolean {
  return markers.some((m) => bodyContainsKeyword(body, m));
}
