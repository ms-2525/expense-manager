/**
 * Categories / Payees toggle for the cashback rates matrix.
 * Chips live on the Analysis chrome row (next to All accounts), both blue.
 */

import type { FilterChipItem } from '@/ui/components/FilterChipStrip';

export type CashbackRatesDimension = 'categories' | 'payees';

export const CASHBACK_RATES_DIM_CHIPS: readonly FilterChipItem[] = [
  { key: 'categories', label: 'Categories', tone: 'blue' },
  { key: 'payees', label: 'Payees', tone: 'blue' },
];

export function isCashbackRatesDimension(
  v: string,
): v is CashbackRatesDimension {
  return v === 'categories' || v === 'payees';
}
