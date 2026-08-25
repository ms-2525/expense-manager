import {
  investmentBudgetWarning,
  masterScopeBudgetWarning,
} from '../ui/budgetSettingsCopy';

describe('budget Settings copy', () => {
  it('names the category and count for investment flip', () => {
    const copy = investmentBudgetWarning('Groceries', 2);
    expect(copy.message).toContain('Groceries');
    expect(copy.message).toContain('2 budgets');
  });

  it('names the budget count for master-scope delete-all', () => {
    const copy = masterScopeBudgetWarning(3);
    expect(copy.value).toBe('3');
    expect(copy.footnote).toMatch(/deleted/i);
  });
});
