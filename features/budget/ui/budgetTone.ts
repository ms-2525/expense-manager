import { colors } from '@/ui/theme/tokens';

import type { BudgetBarTone } from '../domain';

export type BudgetCountBucket = 'ok' | 'warning' | 'red';

export function budgetToneBucket(
  tone: BudgetBarTone | null,
): BudgetCountBucket | null {
  if (tone == null) return null;
  if (tone === 'under' || tone === 'cleared') return 'ok';
  if (tone === 'close') return 'warning';
  return 'red';
}

export function barColor(tone: BudgetBarTone | null): string | null {
  if (tone === 'under') return colors.primary;
  if (tone === 'close') return colors.btnWarningLabel;
  if (tone === 'over' || tone === 'behind') return colors.moneyNegative;
  if (tone === 'cleared') return colors.moneyPositive;
  return null;
}
