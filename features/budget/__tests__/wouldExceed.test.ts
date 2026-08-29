import { wouldExceedBudgets } from '../domain/wouldExceed';
import type { BudgetProjectInput, BudgetSpendLine } from '../domain/types';

const GROCERIES = 'cat-groc';
const FRUIT = 'sub-fruit';
const VEG = 'sub-veg';
const NOW = new Date(2026, 7, 20, 12, 0, 0, 0);

function parent(
  overrides: Partial<BudgetProjectInput> = {},
): BudgetProjectInput {
  return {
    id: 'b-groc',
    categoryId: GROCERIES,
    subcategoryId: null,
    parentBudgetId: null,
    grain: 'month',
    amountMinor: 1_500_000,
    startIso: '2026-04-01',
    endIso: '2027-03-31',
    flow: 'expense',
    name: 'Groceries',
    ...overrides,
  };
}

function line(overrides: Partial<BudgetSpendLine> = {}): BudgetSpendLine {
  return {
    transactionId: 't1',
    transactionDate: '2026-07-15',
    type: 'expense',
    amountMinor: 100_000,
    categoryId: GROCERIES,
    subcategoryId: null,
    categoryIsInvestment: false,
    ...overrides,
  };
}

describe('wouldExceedBudgets', () => {
  it('July posting hits the July card, not June', () => {
    const june = parent({
      id: 'jun',
      startIso: '2026-06-01',
      endIso: '2026-06-30',
      amountMinor: 10_000,
    });
    const july = parent({
      id: 'jul',
      startIso: '2026-07-01',
      endIso: '2026-07-31',
      amountMinor: 1_500_000,
    });
    expect(
      wouldExceedBudgets({
        posting: line({
          transactionDate: '2026-07-15',
          amountMinor: 2_000_000,
        }),
        definitions: [june, july],
        lines: [],
        fyStartMonth: 4,
        now: NOW,
      }),
    ).toBe(true);

    expect(
      wouldExceedBudgets({
        posting: line({
          transactionDate: '2026-07-15',
          amountMinor: 50_000,
        }),
        definitions: [june, july],
        lines: [],
        fyStartMonth: 4,
        now: NOW,
      }),
    ).toBe(false);
  });

  it('Fruit posting with a Fruit slice does not flag leftover', () => {
    const groc = parent({ amountMinor: 1_500_000 });
    const fruit: BudgetProjectInput = {
      ...groc,
      id: 'b-fruit',
      subcategoryId: FRUIT,
      parentBudgetId: 'b-groc',
      amountMinor: 1_200_000,
      name: 'Fruit',
    };
    expect(
      wouldExceedBudgets({
        posting: line({
          subcategoryId: FRUIT,
          amountMinor: 200_000,
        }),
        definitions: [groc, fruit],
        lines: [],
        fyStartMonth: 4,
        now: NOW,
      }),
    ).toBe(false);
  });

  it('leftover 0 + unbudgeted sub spend does not flag (no leftover card; parent still has room)', () => {
    const groc = parent({ amountMinor: 1_500_000 });
    const fruit: BudgetProjectInput = {
      ...groc,
      id: 'b-fruit',
      subcategoryId: FRUIT,
      parentBudgetId: 'b-groc',
      amountMinor: 1_500_000,
      name: 'Fruit',
    };
    expect(
      wouldExceedBudgets({
        posting: line({ subcategoryId: VEG, amountMinor: 10_000 }),
        definitions: [groc, fruit],
        lines: [],
        fyStartMonth: 4,
        now: NOW,
      }),
    ).toBe(false);
  });

  it('does not flag income postings', () => {
    const salary = parent({
      id: 'sal',
      categoryId: 'cat-sal',
      flow: 'income',
      amountMinor: 8_000_000,
      name: 'Salary',
    });
    expect(
      wouldExceedBudgets({
        posting: line({
          type: 'income',
          categoryId: 'cat-sal',
          amountMinor: 100,
        }),
        definitions: [salary],
        lines: [],
        fyStartMonth: 4,
        now: NOW,
      }),
    ).toBe(false);
  });
});
