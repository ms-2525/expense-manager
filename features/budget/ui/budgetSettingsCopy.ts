/** Settings warnings when master-scope or Investment would affect budgets. */

export function investmentBudgetWarning(categoryName: string, count: number): {
  title: string;
  message: string;
} {
  const n = count === 1 ? '1 budget' : `${count} budgets`;
  return {
    title: 'Move this category on Budget?',
    message: `“${categoryName}” has ${n}. They stay, and will show under the other Budget tab (Expense ↔ Investment) after you save.`,
  };
}

export function masterScopeBudgetWarning(count: number): {
  label: string;
  value: string;
  footnote: string;
} {
  return {
    label: 'Budgets to remove',
    value: String(count),
    footnote:
      'Existing budgets will be deleted. You can add them again after the switch.',
  };
}
