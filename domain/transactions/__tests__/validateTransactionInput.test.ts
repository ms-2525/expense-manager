import {
  assertCategoryKindForTransactionType,
  assertSubcategoryRequiresCategory,
  assertTransactionInputRules,
  collectTransactionInputRuleIssues,
  type TransactionInputRules,
} from '../validateTransactionInput';

const expenseBase = (): TransactionInputRules => ({
  type: 'expense',
  incomeAmountMinor: 0,
  expenseAmountMinor: 300,
  transferAmountMinor: 0,
  outflowAccountId: 'acct-a',
  inflowAccountId: null,
  categoryId: 'cat-exp',
});

describe('collectTransactionInputRuleIssues', () => {
  it('rejects transfer with same accounts', () => {
    const issues = collectTransactionInputRuleIssues({
      type: 'transfer',
      incomeAmountMinor: 0,
      expenseAmountMinor: 0,
      transferAmountMinor: 100,
      outflowAccountId: 'a',
      inflowAccountId: 'a',
    });
    expect(issues.some((m) => /different/i.test(m))).toBe(true);
  });

  it('rejects transfer amount <= 0', () => {
    const issues = collectTransactionInputRuleIssues({
      type: 'transfer',
      incomeAmountMinor: 0,
      expenseAmountMinor: 0,
      transferAmountMinor: 0,
      outflowAccountId: 'a',
      inflowAccountId: 'b',
    });
    expect(issues.some((m) => /greater than zero/i.test(m))).toBe(true);
  });

  it('rejects expense and income of +0 and -0', () => {
    expect(
      collectTransactionInputRuleIssues({
        ...expenseBase(),
        expenseAmountMinor: 0,
      }),
    ).toContain('Expense amount is required.');
    expect(
      collectTransactionInputRuleIssues({
        ...expenseBase(),
        expenseAmountMinor: -0,
      }),
    ).toContain('Expense amount is required.');
    expect(
      collectTransactionInputRuleIssues({
        type: 'income',
        incomeAmountMinor: 0,
        expenseAmountMinor: 0,
        transferAmountMinor: 0,
        inflowAccountId: 'acct-a',
        categoryId: 'cat-inc',
      }),
    ).toContain('Income amount is required.');
    expect(
      collectTransactionInputRuleIssues({
        type: 'income',
        incomeAmountMinor: -0,
        expenseAmountMinor: 0,
        transferAmountMinor: 0,
        inflowAccountId: 'acct-a',
        categoryId: 'cat-inc',
      }),
    ).toContain('Income amount is required.');
  });

  it('rejects transfer of IEEE -0', () => {
    const issues = collectTransactionInputRuleIssues({
      type: 'transfer',
      incomeAmountMinor: 0,
      expenseAmountMinor: 0,
      transferAmountMinor: -0,
      outflowAccountId: 'a',
      inflowAccountId: 'b',
    });
    expect(issues.some((m) => /greater than zero/i.test(m))).toBe(true);
  });

  it('allows negative expense (refund)', () => {
    expect(
      collectTransactionInputRuleIssues({
        ...expenseBase(),
        expenseAmountMinor: -50,
      }),
    ).toEqual([]);
  });

  it('requires income category and inflow account', () => {
    const issues = collectTransactionInputRuleIssues({
      type: 'income',
      incomeAmountMinor: 100,
      expenseAmountMinor: 0,
      transferAmountMinor: 0,
      outflowAccountId: null,
      inflowAccountId: null,
      categoryId: null,
    });
    expect(issues).toContain('Account is required for income.');
    expect(issues).toContain('Category is required for income.');
  });

  it('rejects expense with inflow account set', () => {
    const issues = collectTransactionInputRuleIssues({
      ...expenseBase(),
      inflowAccountId: 'acct-b',
    });
    expect(issues).toContain('Expense must not set an inflow account.');
  });

  it('rejects transfer with category', () => {
    const issues = collectTransactionInputRuleIssues({
      type: 'transfer',
      incomeAmountMinor: 0,
      expenseAmountMinor: 0,
      transferAmountMinor: 100,
      outflowAccountId: 'a',
      inflowAccountId: 'b',
      categoryId: 'cat-exp',
    });
    expect(issues).toContain('Transfer cannot have a category.');
  });

  it('rejects multiple non-zero amount roles', () => {
    const issues = collectTransactionInputRuleIssues({
      type: 'expense',
      incomeAmountMinor: 10,
      expenseAmountMinor: 20,
      transferAmountMinor: 0,
      outflowAccountId: 'a',
      categoryId: 'c',
    });
    expect(issues).toContain('Expense must only use the expense amount.');
    expect(issues).toContain('Only one amount role may be non-zero.');
  });
});

describe('assertTransactionInputRules', () => {
  it('throws first issue with stable message', () => {
    expect(() =>
      assertTransactionInputRules({
        type: 'transfer',
        incomeAmountMinor: 0,
        expenseAmountMinor: 0,
        transferAmountMinor: 100,
        outflowAccountId: 'x',
        inflowAccountId: 'x',
      }),
    ).toThrow('From and To accounts must be different.');
  });
});

describe('assertCategoryKindForTransactionType', () => {
  it('matches income and expense kinds', () => {
    expect(() =>
      assertCategoryKindForTransactionType('expense', 'income'),
    ).toThrow(/expense category/i);
    expect(() =>
      assertCategoryKindForTransactionType('income', 'expense'),
    ).toThrow(/income category/i);
    expect(() =>
      assertCategoryKindForTransactionType('expense', 'expense'),
    ).not.toThrow();
  });
});

describe('assertSubcategoryRequiresCategory', () => {
  it('requires parent category when subcategory set', () => {
    expect(() =>
      assertSubcategoryRequiresCategory('sub-1', null),
    ).toThrow(/requires a category/i);
    expect(() =>
      assertSubcategoryRequiresCategory('sub-1', 'cat-exp'),
    ).not.toThrow();
  });
});
