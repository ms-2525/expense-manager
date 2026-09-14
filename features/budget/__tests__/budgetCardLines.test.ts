import {
  analysisFormToCashflowDisplayMinor,
  type AnalysisLine,
} from '@/domain/analysis';
import { globalListDayTotalsFromSignedRows } from '@/domain/money';
import { buildDaySections } from '@/ui/components/ledgerDaySections';

import type { BudgetProjectInput } from '../domain';
import {
  budgetBreakupRows,
  budgetBreakupTxnTarget,
  budgetCardOpensBreakup,
  budgetCardPressAccessibilityLabel,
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
    rewardPointValuePaise: 100,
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
    line({
      transactionId: 'veg-refund',
      subcategoryId: VEG,
      amountMinor: -10_000,
      transactionDate: '2026-08-20',
    }),
  ];

  it('parent envelope includes Fruit and leftover postings in the box', () => {
    const ids = filterLinesForBudgetCard({
      card: { id: 'b-groc', parentBudgetId: null, isLeftover: false, ...CLIP },
      definitions,
      lines,
    }).map((row) => row.transactionId);
    expect(ids).toEqual(['veg-refund', 'fruit', 'veg', 'bare']);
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
    expect(ids).toEqual(['veg-refund', 'veg', 'bare']);
  });

  it('day sections on leftover lines use this list’s nets (refunds included)', () => {
    const leftoverLines = filterLinesForBudgetCard({
      card: {
        id: leftoverCardId('b-groc'),
        parentBudgetId: 'b-groc',
        isLeftover: true,
        ...CLIP,
      },
      definitions,
      lines,
    });
    const sections = buildDaySections(
      leftoverLines.map((row) => ({ ...row, id: row.transactionId })),
      globalListDayTotalsFromSignedRows(
        leftoverLines.map((row) => ({
          transactionDate: row.transactionDate,
          type: row.type,
          amountMinor: analysisFormToCashflowDisplayMinor(
            row.type,
            row.amountMinor,
          ),
          categoryIsInvestment: row.categoryIsInvestment,
        })),
      ),
      'DD-MMM-YYYY',
    );
    expect(sections.map((s) => s.dateIso)).toEqual([
      '2026-08-20',
      '2026-08-10',
    ]);
    expect(sections[0]!.data.map((d) => d.transactionId)).toEqual([
      'veg-refund',
    ]);
    expect(sections[0]!.totals.netMinor).toBe(
      analysisFormToCashflowDisplayMinor('expense', -10_000),
    );
    expect(sections[1]!.totals.netMinor).toBe(
      analysisFormToCashflowDisplayMinor('expense', 80_000) +
        analysisFormToCashflowDisplayMinor('expense', 20_000),
    );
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

describe('budgetCardOpensBreakup', () => {
  it('opens breakup on parent and leftover, not a budgeted sub', () => {
    expect(
      budgetCardOpensBreakup({ isLeftover: false, parentBudgetId: null }),
    ).toBe(true);
    expect(
      budgetCardOpensBreakup({
        isLeftover: true,
        parentBudgetId: 'b-groc',
      }),
    ).toBe(true);
    expect(
      budgetCardOpensBreakup({
        isLeftover: false,
        parentBudgetId: 'b-groc',
      }),
    ).toBe(false);
  });
});

describe('budgetCardPressAccessibilityLabel', () => {
  it('says breakup for parent and leftover, transactions for a named sub', () => {
    expect(
      budgetCardPressAccessibilityLabel(
        { isLeftover: false, parentBudgetId: null },
        'Groceries',
      ),
    ).toBe('View Groceries breakup');
    expect(
      budgetCardPressAccessibilityLabel(
        { isLeftover: true, parentBudgetId: 'b-groc' },
        'All other sub-categories (1)',
      ),
    ).toBe('View All other sub-categories (1) breakup');
    expect(
      budgetCardPressAccessibilityLabel(
        { isLeftover: false, parentBudgetId: 'b-groc' },
        'Fruit',
      ),
    ).toBe('View Fruit transactions');
  });
});

describe('budgetBreakupTxnTarget', () => {
  it('opens a stored slice card with no extra sub filter', () => {
    expect(
      budgetBreakupTxnTarget({
        storedCardId: 'b-fruit',
        subcategoryId: 'sub-fruit',
        sourceId: 'b-groc',
        leftoverPaintId: 'b-groc::leftover',
      }),
    ).toEqual({ cardId: 'b-fruit', subcategoryId: null });
  });

  it('opens leftover when painted, else the parent, filtered to that sub', () => {
    expect(
      budgetBreakupTxnTarget({
        storedCardId: null,
        subcategoryId: 'sub-veg',
        sourceId: 'b-groc',
        leftoverPaintId: 'b-groc::leftover',
      }),
    ).toEqual({
      cardId: 'b-groc::leftover',
      subcategoryId: 'sub-veg',
    });
    expect(
      budgetBreakupTxnTarget({
        storedCardId: null,
        subcategoryId: 'sub-veg',
        sourceId: 'b-groc',
        leftoverPaintId: null,
      }),
    ).toEqual({ cardId: 'b-groc', subcategoryId: 'sub-veg' });
  });
});

describe('budgetBreakupRows', () => {
  const groc = parent();
  const fruit = fruitSlice();
  const definitions = [groc, fruit];
  const subs = [
    { id: FRUIT, categoryId: GROCERIES, name: 'Fruit', icon: '🍎' },
    { id: VEG, categoryId: GROCERIES, name: 'Veg', icon: '🥦' },
    { id: 'sub-dairy', categoryId: GROCERIES, name: 'Dairy', icon: '🥛' },
  ];
  const lines = [
    line({ transactionId: 'fruit', subcategoryId: FRUIT, amountMinor: 400_000 }),
    line({ transactionId: 'veg', subcategoryId: VEG, amountMinor: 80_000 }),
    line({
      transactionId: 'veg-refund',
      subcategoryId: VEG,
      amountMinor: -10_000,
    }),
    line({ transactionId: 'bare', subcategoryId: null, amountMinor: 20_000 }),
  ];

  it('parent lists stored slices and other subs by signed net (refunds in the total)', () => {
    const rows = budgetBreakupRows({
      card: { id: 'b-groc', parentBudgetId: null, isLeftover: false, ...CLIP },
      definitions,
      lines,
      subcategories: subs,
    });
    expect(rows.map((r) => r.name)).toEqual(['Fruit', 'Veg']);
    expect(rows[0]!.netMinor).toBe(400_000);
    expect(rows[1]!.netMinor).toBe(70_000);
    expect(rows[0]!.storedCardId).toBe('b-fruit');
    expect(rows[1]!.storedCardId).toBeNull();
    expect(rows[0]!.icon).toBe('🍎');
    expect(rows[1]!.icon).toBe('🥦');
  });

  it('keeps a stored slice on the parent breakup at 0 when it has no postings', () => {
    const rows = budgetBreakupRows({
      card: { id: 'b-groc', parentBudgetId: null, isLeftover: false, ...CLIP },
      definitions,
      lines: [
        line({ transactionId: 'veg', subcategoryId: VEG, amountMinor: 80_000 }),
      ],
      subcategories: subs,
    });
    expect(rows.map((r) => r.name)).toEqual(['Fruit', 'Veg']);
    expect(rows[0]!.netMinor).toBe(0);
    expect(rows[0]!.storedCardId).toBe('b-fruit');
  });

  it('leftover lists unbudgeted subs only', () => {
    const rows = budgetBreakupRows({
      card: {
        id: leftoverCardId('b-groc'),
        parentBudgetId: 'b-groc',
        isLeftover: true,
        ...CLIP,
      },
      definitions,
      lines,
      subcategories: subs,
    });
    expect(rows.map((r) => r.name)).toEqual(['Veg']);
    expect(rows[0]!.netMinor).toBe(70_000);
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
