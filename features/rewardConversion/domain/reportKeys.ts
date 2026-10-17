/**
 * Report labels for cashback + reward-conversion pairs.
 *
 * UI hosts import these; `domain/analysis` and `domain/money` stay
 * feature-import-free. `*` / `→` joins only when the resolved point value is
 * not the neutral ₹1.00 and the rate is not a bare 0% / no rate.
 */

import { cashbackEffectiveBp } from '@/domain/analysis/aggregation';
import { formatPercentLabel } from '@/domain/money';

import { resolveRewardPointValuePaise } from './resolveValue';

/** Structural pair — domain `CashbackReportRatePair` is assignable. */
export type RewardConversionReportPair = {
  percentBp: number;
  rewardPointValuePaise: number;
};

/** Point value in rupees with two decimals, with symbol: 25 → "₹0.25". */
function pointValueRupeeText(paise: number): string {
  return `₹${(paise / 100).toFixed(2)}`;
}

/**
 * Effective rate (display only): `cashbackEffectiveBp`. Never stored.
 */
function effectivePercentLabel(percentBp: number, paise: number): string {
  return formatPercentLabel(cashbackEffectiveBp(percentBp, paise));
}

/**
 * Stacked By-rate subtitle: `1 pt = ₹0.25 · effective 1.25%`.
 * `null` when the row stays a single line (neutral ₹1.00, 0%, or no rate).
 */
export function cashbackByRateSubtitle(
  percentBp: number | null,
  storedPointValuePaise: number | null | undefined,
): string | null {
  if (percentBp == null || percentBp === 0) return null;
  const paise = resolveRewardPointValuePaise(storedPointValuePaise);
  if (paise === 100) return null;
  return `1 pt = ${pointValueRupeeText(paise)} · effective ${effectivePercentLabel(percentBp, paise)}`;
}

/**
 * Matrix cell sublabel: `₹0.25 → 1.25%`.
 * `null` when the cell entry stays a single `5%` line.
 */
export function cashbackRatesCellSublabel(
  percentBp: number | null,
  storedPointValuePaise: number | null | undefined,
): string | null {
  if (percentBp == null || percentBp === 0) return null;
  const paise = resolveRewardPointValuePaise(storedPointValuePaise);
  if (paise === 100) return null;
  return `${pointValueRupeeText(paise)} → ${effectivePercentLabel(percentBp, paise)}`;
}

/**
 * Pair equality after flag-aware resolution: a stored 25 with the flag off
 * equals neutral 100, so rows/cells merge exactly like the pre-feature app.
 */
export function sameCashbackRatePair(
  a: RewardConversionReportPair | 'none',
  b: RewardConversionReportPair | 'none',
): boolean {
  if (a === 'none' || b === 'none') return a === b;
  return (
    a.percentBp === b.percentBp &&
    resolveRewardPointValuePaise(a.rewardPointValuePaise) ===
      resolveRewardPointValuePaise(b.rewardPointValuePaise)
  );
}
