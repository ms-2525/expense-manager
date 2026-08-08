/**
 * Letter / digit master icons render as monograms (circular border).
 * True emoji stay plain — no border. Shared by UI display + picker MRU rules.
 */

import { firstGrapheme } from '@/domain/text/firstGrapheme';

import { SYSTEM_OTHERS_ICON } from './systemCategory';

/** Enclosed Alphanumerics (①…Ⓩ) + Enclosed Alphanumeric Supplement (🅐…🆭). */
function isEnclosedAlphanumericCodePoint(cp: number): boolean {
  return (
    (cp >= 0x2460 && cp <= 0x24ff) || (cp >= 0x1f100 && cp <= 0x1f1ff)
  );
}

/**
 * True when the icon should show a circular monogram border.
 * Covers A–Z, a–z, 0–9, other Unicode letters/numbers, enclosed forms
 * (e.g. 🅢 U+1F162), and the system Others glyph.
 */
export function isLetterOrNumberIcon(
  raw: string | null | undefined,
): boolean {
  const g = firstGrapheme(raw?.trim() ?? '');
  if (!g) return false;
  if (g === SYSTEM_OTHERS_ICON) return true;
  if (/^[A-Za-z0-9]$/.test(g)) return true;
  if (/^\p{L}$/u.test(g) || /^\p{N}$/u.test(g)) return true;
  const cp = g.codePointAt(0);
  if (cp != null && isEnclosedAlphanumericCodePoint(cp)) return true;
  return false;
}
