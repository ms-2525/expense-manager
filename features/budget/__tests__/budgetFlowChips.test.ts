import {
  buildBudgetFlowChips,
  buildBudgetPageFilterChips,
  isBudgetFlowChipKey,
} from '../ui/budgetFlowChips';

describe('buildBudgetFlowChips', () => {
  it('paints Expense / Income / Investment with saved-row counts', () => {
    expect(
      buildBudgetFlowChips({ expense: 2, income: 0, investment: 1 }),
    ).toEqual([
      {
        key: 'expense',
        label: 'Expense',
        tone: 'red',
        count: 2,
        accessibilityLabel: 'Expense, 2 budgets',
      },
      {
        key: 'income',
        label: 'Income',
        tone: 'green',
        count: 0,
        accessibilityLabel: 'Income, 0 budgets',
      },
      {
        key: 'investment',
        label: 'Investment',
        tone: 'amber',
        count: 1,
        accessibilityLabel: 'Investment, 1 budget',
      },
    ]);
  });
});

describe('isBudgetFlowChipKey', () => {
  it('accepts the three flow tabs and rejects the Categories chip', () => {
    expect(isBudgetFlowChipKey('expense')).toBe(true);
    expect(isBudgetFlowChipKey('income')).toBe(true);
    expect(isBudgetFlowChipKey('investment')).toBe(true);
    expect(isBudgetFlowChipKey('categories')).toBe(false);
    expect(isBudgetFlowChipKey('groceries')).toBe(false);
  });
});

describe('buildBudgetPageFilterChips', () => {
  it('appends one Categories chip and keeps flow independently selected', () => {
    const chips = buildBudgetPageFilterChips({
      flowChips: buildBudgetFlowChips({ expense: 2, income: 0, investment: 1 }),
      flow: 'expense',
      categoryChip: {
        key: 'categories',
        label: 'Fuel',
        tone: 'blue',
        selected: true,
      },
    });
    expect(chips.map((c) => c.key)).toEqual([
      'expense',
      'income',
      'investment',
      'categories',
    ]);
    expect(chips.find((c) => c.key === 'expense')?.selected).toBe(true);
    expect(chips.find((c) => c.key === 'income')?.selected).toBe(false);
    expect(chips.find((c) => c.key === 'categories')?.selected).toBe(true);
  });
});
