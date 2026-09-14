/**
 * Resolve a stored / snapshot reward point value for display and math.
 * Flag off, missing, or invalid → neutral ₹1.00 (100 paise), so every caller
 * without a value behaves exactly like the pre-feature app.
 */

import { NEUTRAL_REWARD_POINT_VALUE_PAISE } from '@/domain/money';

import { REWARD_CONVERSION_ENABLED } from '../config';

export function resolveRewardPointValuePaise(
  stored: number | null | undefined,
): number {
  if (!REWARD_CONVERSION_ENABLED) return NEUTRAL_REWARD_POINT_VALUE_PAISE;
  if (stored == null || !Number.isInteger(stored) || stored < 1) {
    return NEUTRAL_REWARD_POINT_VALUE_PAISE;
  }
  return stored;
}
