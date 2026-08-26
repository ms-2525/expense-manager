/**
 * Budget tab grouping. Time = grain wells. Category = one board per
 * category with grain chips (prototype C). Session-only; default category.
 */

export const BUDGET_PAGE_VIEWS = ['time', 'category'] as const;
export type BudgetPageView = (typeof BUDGET_PAGE_VIEWS)[number];

export const DEFAULT_BUDGET_PAGE_VIEW: BudgetPageView = 'category';

export function budgetPageViewToggle(view: BudgetPageView): {
  icon: 'grid-outline' | 'calendar-outline';
  accessibilityLabel: string;
} {
  if (view === 'category') {
    return {
      icon: 'calendar-outline',
      accessibilityLabel: 'Show time view',
    };
  }
  return {
    icon: 'grid-outline',
    accessibilityLabel: 'Show category view',
  };
}
