/**
 * Display strings for reward conversion — ledger pill + closed Cashback % well.
 *
 * `*` joins the percent and the point value only when the resolved value is
 * not the neutral ₹1.00 and the rate is not a bare 0%. The point number never
 * carries ₹; the signed ₹ stays the field's `valueAccent`.
 */

import {
  formatPercentLabel,
  NEUTRAL_REWARD_POINT_VALUE_PAISE,
} from '@/domain/money';

import { resolveRewardPointValuePaise } from './resolveValue';

/** Point value in rupees with two decimals, no symbol: 25 → "0.25". */
function pointValueText(paise: number): string {
  return (paise / 100).toFixed(2);
}

function cashbackRateLabel(
  percentBp: number,
  pointValuePaise: number | null | undefined,
): string {
  const percent = formatPercentLabel(percentBp);
  if (percentBp === 0) return percent;
  const value = resolveRewardPointValuePaise(pointValuePaise);
  if (value === NEUTRAL_REWARD_POINT_VALUE_PAISE) return percent;
  return `${percent}*${pointValueText(value)}`;
}

/** Ledger pill: `5%*0.25 CB`, plain `5% CB` at ₹1.00, bare `0% CB`. */
export function cashbackPillLabel(
  percentBp: number,
  pointValuePaise: number | null | undefined,
): string {
  return `${cashbackRateLabel(percentBp, pointValuePaise)} CB`;
}

/** Closed Cashback % well: `5%*0.25`; sheet options stay plain `5%`. */
export function cashbackWellLabel(
  percentBp: number,
  pointValuePaise: number | null | undefined,
): string {
  return cashbackRateLabel(percentBp, pointValuePaise);
}
