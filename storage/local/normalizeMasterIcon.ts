/**
 * Master/account icon write boundary — always one grapheme or null before SQLite.
 * Rules live in domain/masters (legacy Ionicons map + grapheme cut); storage
 * reuses that single pure source so Settings UI and writes stay consistent.
 */

import { normalizeMasterEmoji } from '@/domain/masters';

/** Normalize icon for INSERT/UPDATE — never multi-glyph junk in SQLite. */
export function normalizeMasterIcon(
  raw: string | null | undefined,
): string | null {
  return normalizeMasterEmoji(raw);
}
