/**
 * Parse the editor's `1 point = ₹` text into integer paise.
 * Blank = neutral ₹1.00; typed 0 / negative / junk / >2 decimals = error.
 */

import {
  displayToMinor,
  MoneyFormatError,
  NEUTRAL_REWARD_POINT_VALUE_PAISE,
} from '@/domain/money';

/** Neutral value: 1 pt = ₹1.00 — identical to pre-feature cashback. */
export const REWARD_POINT_VALUE_PAISE_DEFAULT =
  NEUTRAL_REWARD_POINT_VALUE_PAISE;

/** ₹0.01 – ₹1,000.00 as integer paise. */
export const REWARD_POINT_VALUE_PAISE_MIN = 1;
export const REWARD_POINT_VALUE_PAISE_MAX = 100_000;

const INVALID_NUMBER_ERROR =
  'Use a number with up to 2 decimals, like 0.25.';
const OUT_OF_RANGE_ERROR = 'Enter a value between 0.01 and 1,000.00.';

export type RewardPointValueParseResult =
  | { ok: true; paise: number }
  | { ok: false; error: string };

export function parseRewardPointValueInput(
  text: string,
): RewardPointValueParseResult {
  const trimmed = text.trim();
  if (!trimmed) {
    return { ok: true, paise: REWARD_POINT_VALUE_PAISE_DEFAULT };
  }

  let paise: number;
  try {
    paise = displayToMinor(trimmed);
  } catch (e) {
    if (e instanceof MoneyFormatError) {
      return { ok: false, error: INVALID_NUMBER_ERROR };
    }
    throw e;
  }

  if (
    paise < REWARD_POINT_VALUE_PAISE_MIN ||
    paise > REWARD_POINT_VALUE_PAISE_MAX
  ) {
    return { ok: false, error: OUT_OF_RANGE_ERROR };
  }

  return { ok: true, paise };
}
