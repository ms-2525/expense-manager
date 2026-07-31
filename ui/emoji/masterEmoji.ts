/**
 * App-wide master/account emoji icons — one grapheme, naturally multi-color.
 * Single source of truth for picker presets + normalize/resolve (DRY).
 * Ionicons keys are legacy only; mapped for display / migration.
 */

import { firstGrapheme } from '@/ui/text/firstGrapheme';

/**
 * Top 30 expense-manager presets for the in-app picker.
 * Users can still type/paste any emoji (Emojipedia, system keyboard).
 */
export const MASTER_EMOJI_PICKER = [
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
  '👛', // wallet
  '📦', // delivery / packages
] as const;

export type MasterPickerEmoji = (typeof MASTER_EMOJI_PICKER)[number];

/** Legacy Ionicons-style keys → emoji (starter pack + common modes). */
export const LEGACY_IONICON_TO_EMOJI: Record<string, string> = {
  'restaurant-outline': '🍔',
  'car-outline': '🚗',
  'home-outline': '🏠',
  'cart-outline': '🛒',
  'receipt-outline': '🧾',
  'medkit-outline': '🏥',
  'film-outline': '🎬',
  'cash-outline': '💵',
  'briefcase-outline': '👔',
  'trending-up-outline': '📈',
  'phone-portrait-outline': '📱',
  'card-outline': '💳',
  'globe-outline': '🌐',
  'wallet-outline': '👛',
};

/** Ionicons-style key: lowercase letters/digits with at least one hyphen. */
function isLegacyIoniconKey(value: string): boolean {
  return /^[a-z0-9-]+$/i.test(value) && value.includes('-');
}

/**
 * Normalize user input / stored value to a single emoji/glyph, or null if empty.
 * Use for form commits, save payloads, and list display (one path).
 */
export function normalizeMasterEmoji(
  raw: string | null | undefined,
): string | null {
  const trimmed = raw?.trim() ?? '';
  if (!trimmed) return null;
  if (isLegacyIoniconKey(trimmed)) {
    return LEGACY_IONICON_TO_EMOJI[trimmed] ?? null;
  }
  const g = firstGrapheme(trimmed);
  return g.length > 0 ? g : null;
}

/** Alias for display — same rules as normalize (DRY). */
export const resolveMasterEmoji = normalizeMasterEmoji;
