/**
 * Master emoji quick-pick list — pure MRU (most-recent-used) ordering.
 * Defaults + bump rules live here; AsyncStorage I/O stays in storage/prefs.
 */

import { isLetterOrNumberIcon } from './letterIcon';
import { normalizeMasterEmoji } from './masterEmoji';

/** Max slots in the in-app icon quick-pick grid. */
export const MASTER_EMOJI_PICKER_CAP = 28;

/**
 * Default expense-manager presets (first-run / fill after MRU).
 * Order is the initial suggestion order before any user commits.
 */
export const MASTER_EMOJI_PICKER_DEFAULTS = [
  '🍔', // food
  '🛒', // groceries / shopping
  '🍽️', // dining
  '🚗', // transport
  '⛽', // fuel
  '🏠', // home / rent
  '🧾', // bills
  '💡', // utilities
  '📱', // phone / UPI
  '🏥', // health
  '💊', // medicine
  '🎬', // entertainment
  '🎮', // games
  '✈️', // travel
  '🎓', // education
  '👔', // work / freelance
  '💰', // money / salary
  '📈', // interest / investments
  '🎁', // gifts
  '🐕', // pets
  '👶', // kids / family
  '👕', // clothing
  '💇', // personal care
  '🏋️', // fitness
  '☕', // cafe
  '💳', // card
  '🏦', // bank
  '💵', // cash
] as const;

export type MasterPickerEmoji = (typeof MASTER_EMOJI_PICKER_DEFAULTS)[number];

/**
 * Build a full picker list: stored MRU first (deduped, normalized), then
 * defaults to fill up to `cap`. Always returns exactly min(cap, available).
 */
export function resolveMasterEmojiPicker(
  stored: readonly string[] | null | undefined,
  defaults: readonly string[] = MASTER_EMOJI_PICKER_DEFAULTS,
  cap: number = MASTER_EMOJI_PICKER_CAP,
): string[] {
  const seen = new Set<string>();
  const out: string[] = [];

  const push = (raw: string) => {
    if (out.length >= cap) return;
    const emoji = normalizeMasterEmoji(raw);
    // Letters/digits stay valid entity icons but never occupy quick-pick slots.
    if (!emoji || seen.has(emoji) || isLetterOrNumberIcon(emoji)) return;
    seen.add(emoji);
    out.push(emoji);
  };

  if (stored) {
    for (const item of stored) push(item);
  }
  for (const item of defaults) push(item);

  return out;
}

/**
 * After a real icon commit: put `used` at the front, drop duplicates, refill
 * from defaults so the list stays at `cap`.
 * Empty / invalid used → no reorder. Monograms are dropped in resolve (not in the 30).
 */
export function bumpMasterEmojiPicker(
  current: readonly string[],
  usedRaw: string | null | undefined,
  defaults: readonly string[] = MASTER_EMOJI_PICKER_DEFAULTS,
  cap: number = MASTER_EMOJI_PICKER_CAP,
): string[] {
  const used = normalizeMasterEmoji(usedRaw);
  if (!used) {
    return resolveMasterEmojiPicker(current, defaults, cap);
  }
  // Letter/number filtered inside resolve — single rule for stored + commit.
  return resolveMasterEmojiPicker([used, ...current], defaults, cap);
}
