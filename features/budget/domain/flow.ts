/**
 * Live-join category → Budget tab. Not stored on the row.
 * Same mapping the page uses to fill Expense / Income / Investment.
 */

import type { BudgetFlow } from './types';

export type BudgetFlowCategory = {
  kind: string;
  isInvestment: boolean;
};

export function budgetCategoryFlow(
  cat: BudgetFlowCategory,
): BudgetFlow | null {
  if (cat.kind === 'income') return 'income';
  if (cat.kind === 'expense' && cat.isInvestment) return 'investment';
  if (cat.kind === 'expense') return 'expense';
  return null;
}

export function emptyBudgetFlowCounts(): Record<BudgetFlow, number> {
  return { expense: 0, income: 0, investment: 0 };
}

/** Every saved row (parent + leftover slice). Missing / other-kind cats skip. */
export function countBudgetsByFlow(
  rows: readonly { categoryId: string }[],
  categoryById: ReadonlyMap<string, BudgetFlowCategory>,
): Record<BudgetFlow, number> {
  const counts = emptyBudgetFlowCounts();
  for (const row of rows) {
    const cat = categoryById.get(row.categoryId);
    if (!cat) continue;
    const flow = budgetCategoryFlow(cat);
    if (flow == null) continue;
    counts[flow] += 1;
  }
  return counts;
}
