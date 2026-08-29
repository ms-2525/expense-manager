/**
 * Category-view grain chips — same FilterChip filled/outline as Cards hub
 * Paid / Due soon / Overdue. Hue follows that time-bucket’s parent bar.
 */

import type { FilterChipTone } from '@/ui/components/FilterChipStrip';

import type { BudgetBarTone } from '../domain';
import { budgetToneBucket } from './budgetTone';

export function budgetGrainChipTone(
  tone: BudgetBarTone | null,
): FilterChipTone {
  const bucket = budgetToneBucket(tone);
  if (bucket === 'warning') return 'amber';
  if (bucket === 'exceeded') return 'hotRed';
  if (bucket === 'red') return 'pink';
  return 'green';
}

const CHIP_TONE_RANK: Record<FilterChipTone, number> = {
  blue: 0,
  green: 1,
  amber: 2,
  red: 3,
  pink: 3,
  hotRed: 4,
  purple: 0,
};

/** Red beats amber beats green — a mixed category shows its hottest bucket. */
export function worstBudgetChipTone(
  tones: readonly (BudgetBarTone | null)[],
): FilterChipTone {
  let worst: FilterChipTone = 'green';
  for (const tone of tones) {
    const next = budgetGrainChipTone(tone);
    if (CHIP_TONE_RANK[next] > CHIP_TONE_RANK[worst]) worst = next;
    if (worst === 'hotRed') return 'hotRed';
  }
  return worst;
}
