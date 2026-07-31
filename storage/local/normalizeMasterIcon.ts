/**
 * Master/account icon write boundary — always one grapheme or null before SQLite.
 * Rules live in ui/emoji/masterEmoji (legacy Ionicons map + grapheme cut); storage
 * reuses that single source so Settings UI and any other caller stay consistent.
 */

import { normalizeMasterEmoji } from '@/ui/emoji/masterEmoji';

/** Normalize icon for INSERT/UPDATE — never multi-glyph junk in SQLite. */
export function normalizeMasterIcon(
  raw: string | null | undefined,
): string | null {
  return normalizeMasterEmoji(raw);
}
