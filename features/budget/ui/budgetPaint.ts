/**
 * Live join of budget projection + master emoji for cards.
 * Picker labels still use masterOptionLabel (emoji in the string).
 */

import type { BudgetProjection } from '../domain';

export type BudgetPaintCard = BudgetProjection & { icon: string | null };

export type BudgetPaintGroup = {
  parent: BudgetPaintCard;
  children: readonly BudgetPaintCard[];
};

export function budgetCardIcon(args: {
  subcategoryId: string | null | undefined;
  categoryIcon: string | null | undefined;
  subcategoryIcon: string | null | undefined;
}): string | null {
  if (args.subcategoryId) return args.subcategoryIcon ?? null;
  return args.categoryIcon ?? null;
}

/**
 * Leftover inner card uses the same slate wash as Settings → Categories
 * system rows (`Others`). Named subs stay `custom`.
 */
export function budgetInnerSurfaceVariant(card: {
  isLeftover: boolean;
}): 'system' | 'custom' {
  return card.isLeftover ? 'system' : 'custom';
}
