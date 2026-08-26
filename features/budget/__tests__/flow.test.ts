import {
  budgetCategoryFlow,
  countBudgetsByFlow,
  emptyBudgetFlowCounts,
} from '../domain/flow';

describe('budgetCategoryFlow', () => {
  it('maps income / expense / investment', () => {
    expect(budgetCategoryFlow({ kind: 'income', isInvestment: false })).toBe(
      'income',
    );
    expect(budgetCategoryFlow({ kind: 'expense', isInvestment: false })).toBe(
      'expense',
    );
    expect(budgetCategoryFlow({ kind: 'expense', isInvestment: true })).toBe(
      'investment',
    );
  });

  it('ignores income flagged investment and other kinds', () => {
    expect(budgetCategoryFlow({ kind: 'income', isInvestment: true })).toBe(
      'income',
    );
    expect(budgetCategoryFlow({ kind: 'transfer', isInvestment: false })).toBeNull();
  });
});

describe('countBudgetsByFlow', () => {
  const cats = new Map([
    ['groc', { kind: 'expense', isInvestment: false }],
    ['sal', { kind: 'income', isInvestment: false }],
    ['mf', { kind: 'expense', isInvestment: true }],
  ]);

  it('starts at zero', () => {
    expect(countBudgetsByFlow([], cats)).toEqual(emptyBudgetFlowCounts());
  });

  it('counts parent and leftover-slice rows on the matching tab', () => {
    expect(
      countBudgetsByFlow(
        [
          { categoryId: 'groc' },
          { categoryId: 'groc' },
          { categoryId: 'sal' },
          { categoryId: 'mf' },
        ],
        cats,
      ),
    ).toEqual({ expense: 2, income: 1, investment: 1 });
  });

  it('skips missing categories', () => {
    expect(
      countBudgetsByFlow([{ categoryId: 'gone' }, { categoryId: 'groc' }], cats),
    ).toEqual({ expense: 1, income: 0, investment: 0 });
  });
});
