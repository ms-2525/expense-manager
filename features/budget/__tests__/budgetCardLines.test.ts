import type { AnalysisLine } from '@/domain/analysis';

import type { BudgetProjectInput } from '../domain';
import {
  budgetCardSheetSubtitle,
  budgetCardShowsEdit,
  filterLinesForBudgetCard,
} from '../ui/budgetCardLines';
import { leftoverCardId } from '../domain/match';

const GROCERIES = 'cat-groc';
const FRUIT = 'sub-fruit';
const VEG = 'sub-veg';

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

function fruitSlice(
  overrides: Partial<BudgetProjectInput> = {},
): BudgetProjectInput {
  return {
    id: 'b-fruit',
    categoryId: GROCERIES,
    subcategoryId: FRUIT,
    parentBudgetId: 'b-groc',
    grain: 'month',
    amountMinor: 1_200_000,
    startIso: '2026-04-01',
    endIso: '2027-03-31',
    flow: 'expense',
    name: 'Fruit',
    ...overrides,
  };
}

function line(overrides: Partial<AnalysisLine> = {}): AnalysisLine {
  return {
    transactionId: 't1',
    transactionDate: '2026-08-10',
    type: 'expense',
    amountMinor: 100_000,
    accountId: 'acc',
    accountName: 'Bank',
    accountIcon: null,
    accountType: 'bank',
    accountArchived: false,
    counterAccountId: null,
    counterAccountName: null,
    counterAccountIcon: null,
    counterAccountType: null,
    counterAccountArchived: false,
    categoryId: GROCERIES,
    categoryName: 'Groceries',
    categoryIcon: null,
    categoryIsInvestment: false,
    subcategoryId: null,
    subcategoryName: null,
    subcategoryIcon: null,
    paymentModeId: null,
    paymentModeName: null,
    payeeId: null,
    payeeName: null,
    tagIds: [],
    tagNames: [],
    remarks: null,
    isLinked: false,
    isReconciled: false,
    cashbackPercentBp: 0,
    status: 'manual',
    hasAttachment: false,
    ...overrides,
  };
}

const CLIP = { clipStartIso: '2026-08-01', clipEndIso: '2026-08-31' };

describe('filterLinesForBudgetCard', () => {
  const groc = parent();
  const fruit = fruitSlice();
  const definitions = [groc, fruit];
  const lines = [
    line({ transactionId: 'fruit', subcategoryId: FRUIT, amountMinor: 400_000 }),
    line({ transactionId: 'veg', subcategoryId: VEG, amountMinor: 80_000 }),
    line({ transactionId: 'bare', subcategoryId: null, amountMinor: 20_000 }),
    line({
      transactionId: 'july',
      subcategoryId: VEG,
      transactionDate: '2026-07-15',
    }),
  ];

  it('parent envelope includes Fruit and leftover postings in the box', () => {
    const ids = filterLinesForBudgetCard({
      card: { id: 'b-groc', parentBudgetId: null, isLeftover: false, ...CLIP },
      definitions,
      lines,
    }).map((row) => row.transactionId);
    expect(ids).toEqual(['fruit', 'veg', 'bare']);
  });

  it('Fruit slice lists only Fruit', () => {
    const ids = filterLinesForBudgetCard({
      card: {
        id: 'b-fruit',
        parentBudgetId: 'b-groc',
        isLeftover: false,
        ...CLIP,
      },
      definitions,
      lines,
    }).map((row) => row.transactionId);
    expect(ids).toEqual(['fruit']);
  });

  it('leftover inner card lists Veg + no-sub only', () => {
    const ids = filterLinesForBudgetCard({
      card: {
        id: leftoverCardId('b-groc'),
        parentBudgetId: 'b-groc',
        isLeftover: true,
        ...CLIP,
      },
      definitions,
      lines,
    }).map((row) => row.transactionId);
    expect(ids).toEqual(['veg', 'bare']);
  });

  it('returns no rows when the card is not active in this box', () => {
    expect(
      filterLinesForBudgetCard({
        card: {
          id: 'b-groc',
          parentBudgetId: null,
          isLeftover: false,
          clipStartIso: null,
          clipEndIso: null,
        },
        definitions,
        lines,
      }),
    ).toEqual([]);
  });
});

describe('budgetCardShowsEdit', () => {
  it('hides Edit on leftover (derived, not a stored row)', () => {
    expect(budgetCardShowsEdit({ isLeftover: true })).toBe(false);
    expect(budgetCardShowsEdit({ isLeftover: false })).toBe(true);
  });
});

describe('budgetCardSheetSubtitle', () => {
  it('names flow, Settings range, and All accounts', () => {
    expect(
      budgetCardSheetSubtitle({
        flow: 'expense',
        grain: 'month',
        startIso: '2026-08-01',
        endIso: '2026-08-31',
        dateFormat: 'DD-MMM-YYYY',
      }),
    ).toContain('Expense');
    expect(
      budgetCardSheetSubtitle({
        flow: 'expense',
        grain: 'month',
        startIso: '2026-08-01',
        endIso: '2026-08-31',
        dateFormat: 'DD-MMM-YYYY',
      }),
    ).toContain('All accounts');
  });
});
