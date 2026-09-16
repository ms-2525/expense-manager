import {
  analysisWindowInclusiveSpan,
  analysisWindowNewestPeriodSpan,
  buildAnalysisWindow,
  buildCustomAnalysisWindow,
  formatAnalysisWindowRange,
} from '../periods';
import {
  buildCategoryMatrix,
  buildCompareRows,
  buildTrendSeries,
  buildCalendarDayCells,
  buildTagRankings,
  buildNameFieldRankings,
  filterAnalysisLinesForBreakdown,
  buildCashbackReport,
  cashbackEffectiveBp,
  cashbackReportSourceLines,
  filterCashbackReport,
  formatCashbackReportRateLabel,
  rollupCashbackByNominalRate,
  buildTopSpends,
  buildTopTransactions,
  buildTransferList,
  hubCategoryRowsFromMatrix,
  linesInAnalysisWindow,
  matrixColumnTotals,
} from '../aggregation';
import type { CategoryMatrixRow } from '../aggregation';
import {
  ANALYSIS_FLOWS,
  ANALYSIS_NONE_SUBCATEGORY_ID,
  analysisDateInRange,
  analysisDateOnly,
  analysisFormToCashflowDisplayMinor,
  analysisLineMatchesFlow,
  isAnalysisFlow,
  computeTransferTotals,
  filterAnalysisLinesForCategoryPeriod,
  filterAnalysisLinesHiddenArchived,
  lineTouchesAccount,
  sortAnalysisLinesByAmountDesc,
} from '../lines';
import type { AnalysisLine } from '../lines';
import { partitionAccountsByArchived } from '@/domain/accounts';
import { formatCompactMoneyMinor } from '@/domain/money';
import * as analysisApi from '../index';

const today = new Date();
today.setHours(12, 0, 0, 0);
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const daysAgo = (n: number) => {
  const d = new Date(today);
  d.setDate(d.getDate() - n);
  return iso(d);
};

function line(overrides: Partial<AnalysisLine> = {}): AnalysisLine {
  return {
    transactionId: 'tx1',
    transactionDate: daysAgo(0),
    type: 'expense',
    amountMinor: 1000,
    accountId: 'a1',
    accountName: 'HDFC',
    accountIcon: null,
    accountType: 'Bank',
    accountArchived: false,
    counterAccountId: null,
    counterAccountName: null,
    counterAccountIcon: null,
    counterAccountType: null,
    counterAccountArchived: false,
    categoryId: 'c1',
    categoryName: 'Food',
    categoryIcon: '🍽',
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
    cashbackPercentBp: null,
    rewardPointValuePaise: 100,
    status: 'manual',
    hasAttachment: false,
    ...overrides,
  };
}

describe('analysisFormToCashflowDisplayMinor', () => {
  it('matches Global Transactions cashFlowListSignedAmountMinor', () => {
    // Expense spend → outflow; refund → inflow
    expect(analysisFormToCashflowDisplayMinor('expense', 10_000)).toBe(-10_000);
    expect(analysisFormToCashflowDisplayMinor('expense', -5_000)).toBe(5_000);
    expect(analysisFormToCashflowDisplayMinor('income', 8_000)).toBe(8_000);
    expect(analysisFormToCashflowDisplayMinor('transfer', 2_000)).toBe(2_000);
  });
});

describe('computeTransferTotals', () => {
  it('shows 0 transfer for All accounts (portfolio cancel-out)', () => {
    const lines = [
      line({ type: 'transfer', amountMinor: 5000, accountId: 'a1' }),
      line({ type: 'transfer', amountMinor: 5000, accountId: 'a2', transactionId: 'tx2' }),
    ];
    const t = computeTransferTotals(lines, null);
    expect(t.transferMinor).toBe(0);
    expect(t.transferCount).toBe(0);
  });

  it('shows signed transfer for the outflow account (Home/ledger parity)', () => {
    const lines = [
      line({
        type: 'transfer',
        amountMinor: 5000,
        accountId: 'a1',
        counterAccountId: 'a2',
      }),
    ];
    const t = computeTransferTotals(lines, 'a1');
    expect(t.transferMinor).toBe(-5000);
    expect(t.transferCount).toBe(1);
  });

  it('shows signed transfer for the inflow account', () => {
    const lines = [
      line({
        type: 'transfer',
        amountMinor: 5000,
        accountId: 'a1',
        counterAccountId: 'a2',
      }),
    ];
    const t = computeTransferTotals(lines, 'a2');
    expect(t.transferMinor).toBe(5000);
    expect(t.transferCount).toBe(1);
  });

  it('sums I/E/T correctly (Global cash-flow: expense spend is −)', () => {
    const lines = [
      line({ type: 'income', amountMinor: 10000, transactionId: 'tx1' }),
      line({ type: 'expense', amountMinor: 3000, transactionId: 'tx2' }),
      line({ type: 'expense', amountMinor: 2000, transactionId: 'tx3' }),
    ];
    const t = computeTransferTotals(lines, 'a1');
    expect(t.incomeMinor).toBe(10000);
    expect(t.incomeCount).toBe(1);
    expect(t.expenseMinor).toBe(-5000);
    expect(t.expenseCount).toBe(2);
  });

  it('nets expense refunds into expense total (cash-flow: spend −, refund +)', () => {
    const lines = [
      line({ type: 'expense', amountMinor: 10_000, transactionId: 'tx1' }),
      line({ type: 'expense', amountMinor: -4_000, transactionId: 'tx2' }),
    ];
    const t = computeTransferTotals(lines, 'a1');
    // −10000 + (+4000) = −6000 net outflow
    expect(t.expenseMinor).toBe(-6_000);
    expect(t.expenseCount).toBe(2);
  });

  it('splits investment expense out of lifestyle expense (E1, cash-flow)', () => {
    const t = computeTransferTotals(
      [
        line({ type: 'expense', amountMinor: 3000, categoryIsInvestment: false }),
        line({
          type: 'expense',
          amountMinor: 2000,
          categoryIsInvestment: true,
          transactionId: 'tx2',
        }),
      ],
      'a1',
    );
    expect(t.expenseMinor).toBe(-3000);
    expect(t.investmentMinor).toBe(-2000);
    expect(t.expenseMinor + t.investmentMinor).toBe(-5000);
  });

  it('R1: investment refund reduces investment outflow (cash-flow +), not income', () => {
    const t = computeTransferTotals(
      [
        line({
          type: 'expense',
          amountMinor: 5_000,
          categoryIsInvestment: true,
        }),
        line({
          type: 'expense',
          amountMinor: -1_500,
          categoryIsInvestment: true,
          transactionId: 'tx2',
        }),
      ],
      'a1',
    );
    // −5000 + (+1500) = −3500
    expect(t.investmentMinor).toBe(-3_500);
    expect(t.incomeMinor).toBe(0);
    expect(t.expenseMinor).toBe(0);
  });
});

describe('isAnalysisFlow', () => {
  it('accepts the type-chip allowlist including all', () => {
    expect(ANALYSIS_FLOWS).toEqual([
      'all',
      'expense',
      'investment',
      'income',
      'transfer',
    ]);
    expect(isAnalysisFlow('all')).toBe(true);
    expect(isAnalysisFlow('expense')).toBe(true);
    expect(isAnalysisFlow('savings')).toBe(false);
    expect(isAnalysisFlow(undefined)).toBe(false);
  });
});

describe('analysisLineMatchesFlow', () => {
  it('classifies expense+flag as investment only', () => {
    expect(
      analysisLineMatchesFlow(
        { type: 'expense', categoryIsInvestment: true },
        'investment',
      ),
    ).toBe(true);
    expect(
      analysisLineMatchesFlow(
        { type: 'expense', categoryIsInvestment: true },
        'expense',
      ),
    ).toBe(false);
    expect(
      analysisLineMatchesFlow(
        { type: 'expense', categoryIsInvestment: false },
        'expense',
      ),
    ).toBe(true);
    expect(
      analysisLineMatchesFlow(
        { type: 'income', categoryIsInvestment: false },
        'all',
      ),
    ).toBe(true);
    expect(
      analysisLineMatchesFlow(
        { type: 'transfer', categoryIsInvestment: false },
        'all',
      ),
    ).toBe(true);
  });

  it('matrix cell drill must use presentation flow — type===investment never matches', () => {
    // Regression for stack handleCellPress which used l.type !== state.flow.
    const inv = line({
      type: 'expense',
      categoryIsInvestment: true,
      categoryName: 'SIP',
      amountMinor: 5_000,
    });
    const lifestyle = line({
      type: 'expense',
      categoryIsInvestment: false,
      categoryName: 'Food',
      amountMinor: 1_000,
      transactionId: 'tx2',
    });
    expect(inv.type).toBe('expense');
    // Stored type stays expense — Investment is presentation flow only.
    expect(analysisLineMatchesFlow(inv, 'expense')).toBe(false);
    expect(analysisLineMatchesFlow(inv, 'investment')).toBe(true);
    expect(analysisLineMatchesFlow(lifestyle, 'investment')).toBe(false);

    const drilled = [inv, lifestyle].filter(
      (l) =>
        analysisLineMatchesFlow(l, 'investment') &&
        l.categoryName === 'SIP',
    );
    expect(drilled.map((l) => l.transactionId)).toEqual(['tx1']);
  });
});

describe('buildCustomAnalysisWindow', () => {
  it('builds a single-period inclusive range', () => {
    const window = buildCustomAnalysisWindow(
      '2026-08-01',
      '2026-08-10',
      'month',
    );
    expect(window.periodCount).toBe(1);
    expect(window.periodOffset).toBe(0);
    expect(window.customRange).toEqual({
      startIso: '2026-08-01',
      endIso: '2026-08-10',
    });
    expect(window.periods[0]!.startIso).toBe('2026-08-01');
    expect(window.periods[0]!.endIso).toBe('2026-08-10');
    expect(window.periods[0]!.range).toContain(' to ');
    expect(window.periods[0]!.range).not.toContain(' – ');
  });

  it('keeps a single-day custom range as one date (no to)', () => {
    const window = buildCustomAnalysisWindow(
      '2026-08-01',
      '2026-08-01',
      'month',
    );
    expect(window.periods[0]!.range).not.toContain(' to ');
    expect(window.periods[0]!.startIso).toBe('2026-08-01');
    expect(window.periods[0]!.endIso).toBe('2026-08-01');
  });

  it('rejects spans over 360 days via assertCustomRange', () => {
    expect(() =>
      buildCustomAnalysisWindow('2026-01-01', '2026-12-31', 'month'),
    ).toThrow(/360/);
  });
});

describe('buildAnalysisWindow', () => {
  it('produces 4 periods for Month grain by default', () => {
    const window = buildAnalysisWindow('month');
    expect(window.periods.length).toBe(4);
    expect(window.periodCount).toBe(4);
    expect(window.periodOffset).toBe(0);
    expect(window.grain).toBe('month');
    expect(window.customRange).toBeNull();
  });

  it('respects custom periodCount (1–12)', () => {
    expect(buildAnalysisWindow('month', 4, 1).periods.length).toBe(1);
    expect(buildAnalysisWindow('month', 4, 12).periods.length).toBe(12);
    expect(buildAnalysisWindow('month', 4, 99).periods.length).toBe(12);
    expect(buildAnalysisWindow('month', 4, 0).periods.length).toBe(1);
  });

  it('shifts the window into the past with periodOffset', () => {
    const now = buildAnalysisWindow('month', 4, 1, 0);
    const prev = buildAnalysisWindow('month', 4, 1, 1);
    expect(prev.periodOffset).toBe(1);
    expect(prev.periods[0]!.endIso < now.periods[0]!.startIso || prev.periods[0]!.endIso < now.periods[0]!.endIso).toBe(
      true,
    );
    // Newest of offset-1 should equal the 2nd column of the unshifted 2-period window
    const two = buildAnalysisWindow('month', 4, 2, 0);
    expect(prev.periods[0]!.startIso).toBe(two.periods[1]!.startIso);
  });

  it('produces 4 periods for Day grain', () => {
    const window = buildAnalysisWindow('day');
    expect(window.periods.length).toBe(4);
    expect(window.periods[0].startIso).toBe(window.periods[0].endIso);
  });

  it('produces 4 periods for Week grain', () => {
    const window = buildAnalysisWindow('week');
    expect(window.periods.length).toBe(4);
  });

  it('produces 4 periods for Quarter grain', () => {
    const window = buildAnalysisWindow('quarter');
    expect(window.periods.length).toBe(4);
  });

  it('produces 4 periods for Year grain', () => {
    const window = buildAnalysisWindow('year');
    expect(window.periods.length).toBe(4);
  });

  it('joins multi-day range strings with to, not an en-dash', () => {
    for (const grain of ['week', 'month', 'quarter', 'year'] as const) {
      const range = buildAnalysisWindow(grain, 4, 1).periods[0]!.range;
      expect(range).toContain(' to ');
      expect(range).not.toContain(' – ');
    }
  });

  it('keeps a single-day grain range as one date (no to)', () => {
    const range = buildAnalysisWindow('day', 4, 1).periods[0]!.range;
    expect(range).not.toContain(' to ');
    expect(range).not.toContain(' – ');
  });

  it('joins the window navigator with to', () => {
    const window = buildAnalysisWindow('month', 4, 4);
    const label = formatAnalysisWindowRange(window);
    expect(label).toContain(' to ');
    expect(label).not.toContain('→');
  });

  it('inclusive span is oldest start through newest end', () => {
    const window = buildAnalysisWindow('month', 4, 3);
    const span = analysisWindowInclusiveSpan(window);
    expect(span).not.toBeNull();
    expect(span!.startIso).toBe(
      window.periods[window.periods.length - 1]!.startIso,
    );
    expect(span!.endIso).toBe(window.periods[0]!.endIso);
  });

  it('newest period span is the period on the field, not last-N', () => {
    const window = buildAnalysisWindow('month', 4, 3);
    const span = analysisWindowNewestPeriodSpan(window);
    const newest = window.periods[0]!;
    expect(span).toEqual({
      startIso: newest.startIso,
      endIso: newest.endIso,
    });
    expect(span!.startIso).not.toBe(
      window.periods[window.periods.length - 1]!.startIso,
    );
  });
});

describe('buildCategoryMatrix', () => {
  it('splits investment cats out of lifestyle expense matrix (and reverse)', () => {
    const window = buildAnalysisWindow('month');
    const day = window.periods[0]!.startIso;
    const lines = [
      line({
        type: 'expense',
        amountMinor: 2_000,
        categoryId: 'c-food',
        categoryName: 'Food',
        categoryIsInvestment: false,
        transactionDate: day,
      }),
      line({
        type: 'expense',
        amountMinor: 10_000,
        categoryId: 'c-sip',
        categoryName: 'SIP',
        categoryIsInvestment: true,
        transactionId: 'tx2',
        transactionDate: day,
      }),
    ];
    const lifestyle = buildCategoryMatrix(lines, window, 'expense');
    expect(lifestyle.map((r) => r.categoryName)).toEqual(['Food']);
    expect(lifestyle[0]!.amounts[0]).toBe(-2_000);

    const inv = buildCategoryMatrix(lines, window, 'investment');
    expect(inv.map((r) => r.categoryName)).toEqual(['SIP']);
    expect(inv[0]!.amounts[0]).toBe(-10_000);

    const all = buildCategoryMatrix(lines, window, 'all');
    expect(all.map((r) => r.categoryName).sort()).toEqual(['Food', 'SIP']);
  });

  it('buckets expense into category rows', () => {
    const window = buildAnalysisWindow('month');
    const lines = [
      line({ type: 'expense', amountMinor: 2000, categoryId: 'c1', categoryName: 'Food', transactionDate: window.periods[0].startIso }),
      line({ type: 'expense', amountMinor: 1500, categoryId: 'c1', categoryName: 'Food', transactionDate: window.periods[0].startIso }),
      line({ type: 'expense', amountMinor: 800, categoryId: 'c2', categoryName: 'Travel', transactionDate: window.periods[1].startIso }),
    ];
    const matrix = buildCategoryMatrix(lines, window, 'expense');
    expect(matrix.length).toBeGreaterThanOrEqual(2);
    const food = matrix.find((r) => r.categoryName === 'Food')!;
    expect(food.amounts[0]).toBe(-3500);
    expect(food.rowTotal).toBe(-3500);
    const travel = matrix.find((r) => r.categoryName === 'Travel')!;
    expect(travel.amounts[0]).toBe(0);
    expect(travel.amounts[1]).toBe(-800);
  });

  it('filters out income when flow is expense', () => {
    const window = buildAnalysisWindow('month');
    const lines = [
      line({ type: 'income', amountMinor: 10000, categoryName: 'Salary', transactionDate: window.periods[0].startIso }),
      line({ type: 'expense', amountMinor: 500, categoryName: 'Food', transactionDate: window.periods[0].startIso }),
    ];
    const matrix = buildCategoryMatrix(lines, window, 'expense');
    expect(matrix.every((r) => r.categoryName !== 'Salary')).toBe(true);
    expect(matrix.some((r) => r.categoryName === 'Food')).toBe(true);
  });

  it('all flow includes I/E/Inv categories and drops transfers', () => {
    const window = buildAnalysisWindow('month');
    const day = window.periods[0]!.startIso;
    const lines = [
      line({
        type: 'income',
        amountMinor: 10_000,
        categoryId: 'c-sal',
        categoryName: 'Salary',
        transactionDate: day,
      }),
      line({
        type: 'expense',
        amountMinor: 500,
        categoryId: 'c-food',
        categoryName: 'Food',
        transactionDate: day,
      }),
      line({
        type: 'transfer',
        amountMinor: 3_000,
        categoryId: 'c-wallet',
        categoryName: 'Wallet',
        transactionDate: day,
        transactionId: 'tx3',
      }),
    ];
    const matrix = buildCategoryMatrix(lines, window, 'all');
    expect(matrix.map((r) => r.categoryName).sort()).toEqual(['Food', 'Salary']);
  });

  it('expense flow excludes investment categories; investment flow keeps only them', () => {
    const window = buildAnalysisWindow('month');
    const lines = [
      line({
        type: 'expense',
        amountMinor: 2000,
        categoryId: 'c-food',
        categoryName: 'Food',
        categoryIsInvestment: false,
        transactionDate: window.periods[0].startIso,
      }),
      line({
        type: 'expense',
        amountMinor: 7000,
        categoryId: 'c-sip',
        categoryName: 'SIP',
        categoryIsInvestment: true,
        transactionId: 'tx-sip',
        transactionDate: window.periods[0].startIso,
      }),
    ];
    const expenseMatrix = buildCategoryMatrix(lines, window, 'expense');
    expect(expenseMatrix.map((r) => r.categoryName)).toEqual(['Food']);
    expect(expenseMatrix[0]!.rowTotal).toBe(-2000);

    const invMatrix = buildCategoryMatrix(lines, window, 'investment');
    expect(invMatrix.map((r) => r.categoryName)).toEqual(['SIP']);
    expect(invMatrix[0]!.rowTotal).toBe(-7000);
  });

  it('handles subcategories', () => {
    const window = buildAnalysisWindow('month');
    const lines = [
      line({
        type: 'expense', amountMinor: 1000, categoryName: 'Food',
        subcategoryId: 's1', subcategoryName: 'Groceries',
        subcategoryIcon: '🛒',
        transactionDate: window.periods[0].startIso,
      }),
    ];
    const matrix = buildCategoryMatrix(lines, window, 'expense');
    const food = matrix.find((r) => r.categoryName === 'Food')!;
    expect(food.subRows.length).toBe(1);
    expect(food.subRows[0].subcategoryName).toBe('Groceries');
    expect(food.subRows[0].subcategoryIcon).toBe('🛒');
    expect(food.subRows[0].amounts[0]).toBe(-1000);
  });

  it('buckets unsubbed lines under No subcategory so parent = sum of subs', () => {
    const window = buildAnalysisWindow('month');
    const day = window.periods[0]!.startIso;
    const lines = [
      line({
        type: 'expense',
        amountMinor: 1_000,
        categoryId: 'c1',
        categoryName: 'Food',
        subcategoryId: 's1',
        subcategoryName: 'Groceries',
        transactionDate: day,
      }),
      line({
        type: 'expense',
        amountMinor: 400,
        categoryId: 'c1',
        categoryName: 'Food',
        subcategoryId: null,
        subcategoryName: null,
        transactionId: 'tx2',
        transactionDate: day,
      }),
    ];
    const matrix = buildCategoryMatrix(lines, window, 'expense');
    const food = matrix.find((r) => r.categoryId === 'c1')!;
    expect(food.amounts[0]).toBe(-1_400);
    expect(food.subRows.map((s) => s.subcategoryName).sort()).toEqual(
      ['Groceries', 'No subcategory'].sort(),
    );
    expect(food.subRows.reduce((s, r) => s + r.amounts[0]!, 0)).toBe(-1_400);
  });

  it('sorts categories by newest period amount descending', () => {
    const window = buildAnalysisWindow('month');
    const lines = [
      line({ type: 'expense', amountMinor: 100, categoryId: 'c1', categoryName: 'Small', transactionDate: window.periods[0].startIso }),
      line({ type: 'expense', amountMinor: 5000, categoryId: 'c2', categoryName: 'Big', transactionDate: window.periods[0].startIso }),
      line({ type: 'expense', amountMinor: 500, categoryId: 'c3', categoryName: 'Mid', transactionDate: window.periods[0].startIso }),
    ];
    const matrix = buildCategoryMatrix(lines, window, 'expense');
    expect(matrix[0].categoryName).toBe('Big');
    expect(matrix[1].categoryName).toBe('Mid');
    expect(matrix[2].categoryName).toBe('Small');
  });

  it('excludes categories with all-zero amounts', () => {
    const window = buildAnalysisWindow('month');
    const lines = [
      line({ type: 'expense', amountMinor: 0, categoryName: 'Zero', transactionDate: '2020-01-01' }),
    ];
    const matrix = buildCategoryMatrix(lines, window, 'expense');
    expect(matrix.length).toBe(0);
  });

  it('nets expense refunds per category (spend − refund)', () => {
    const window = buildAnalysisWindow('month');
    const lines = [
      line({
        type: 'expense',
        amountMinor: 10_000,
        categoryId: 'c1',
        categoryName: 'Food',
        transactionDate: window.periods[0].startIso,
      }),
      line({
        type: 'expense',
        amountMinor: -3_000,
        categoryId: 'c1',
        categoryName: 'Food',
        transactionDate: window.periods[0].startIso,
      }),
    ];
    const matrix = buildCategoryMatrix(lines, window, 'expense');
    const food = matrix.find((r) => r.categoryName === 'Food')!;
    // spend −10000 form → −10000 cf; refund −3000 form → +3000 cf → net −7000
    expect(food.amounts[0]).toBe(-7_000);
    expect(food.rowTotal).toBe(-7_000);
  });

  it('keeps refund-only categories (cash-flow + for refund)', () => {
    const window = buildAnalysisWindow('month');
    const lines = [
      line({
        type: 'expense',
        amountMinor: -5_000,
        categoryId: 'c1',
        categoryName: 'Refunds',
        transactionDate: window.periods[0].startIso,
      }),
    ];
    const matrix = buildCategoryMatrix(lines, window, 'expense');
    // form refund −5000 → cash-flow +5000 (inflow)
    expect(matrix.find((r) => r.categoryName === 'Refunds')?.amounts[0]).toBe(
      5_000,
    );
  });
});

describe('matrixColumnTotals', () => {
  const row = (amounts: number[]): CategoryMatrixRow => ({
    categoryId: `c-${amounts.join('_')}`,
    categoryName: 'Row',
    categoryIcon: null,
    amounts,
    rowTotal: amounts.reduce((sum, a) => sum + a, 0),
    subRows: [],
  });

  it('sums each period column (newest first) and the grand total', () => {
    const totals = matrixColumnTotals([row([-2000, -800]), row([500, 0])], 2);
    expect(totals.periods).toEqual([-1500, -800]);
    expect(totals.grand).toBe(-2300);
  });

  it('treats missing period amounts as zero and no rows as all zero', () => {
    expect(matrixColumnTotals([row([-1000])], 3).periods).toEqual([
      -1000, 0, 0,
    ]);
    expect(matrixColumnTotals([], 2)).toEqual({ periods: [0, 0], grand: 0 });
  });
});

describe('hubCategoryRowsFromMatrix', () => {
  it('keeps only newest-period amounts and expandable subs sorted desc', () => {
    const window = buildAnalysisWindow('month');
    const lines = [
      line({
        type: 'expense',
        amountMinor: 2000,
        categoryId: 'c1',
        categoryName: 'Food',
        subcategoryId: 's1',
        subcategoryName: 'Groceries',
        transactionDate: window.periods[0].startIso,
      }),
      line({
        type: 'expense',
        amountMinor: 1000,
        categoryId: 'c1',
        categoryName: 'Food',
        subcategoryId: 's2',
        subcategoryName: 'Dining',
        transactionDate: window.periods[0].startIso,
      }),
      line({
        type: 'expense',
        amountMinor: 800,
        categoryId: 'c2',
        categoryName: 'Travel',
        transactionDate: window.periods[1].startIso,
      }),
    ];
    const matrix = buildCategoryMatrix(lines, window, 'expense');
    const hub = hubCategoryRowsFromMatrix(matrix);
    expect(hub.map((r) => r.categoryName)).toEqual(['Food']);
    expect(hub[0]!.amountMinor).toBe(-3000);
    expect(hub[0]!.subs.map((s) => s.subcategoryName)).toEqual([
      'Groceries',
      'Dining',
    ]);
    expect(hub[0]!.subs[0]!.amountMinor).toBe(-2000);
  });

  it('omits prior amount when the window has only one period', () => {
    const window = buildCustomAnalysisWindow('2026-08-01', '2026-08-10', 'month');
    expect(window.periods).toHaveLength(1);
    const lines = [
      line({
        type: 'expense',
        amountMinor: 2000,
        categoryId: 'c1',
        categoryName: 'Food',
        transactionDate: window.periods[0]!.startIso,
      }),
    ];
    const matrix = buildCategoryMatrix(lines, window, 'expense');
    const hub = hubCategoryRowsFromMatrix(matrix);
    expect(hub).toHaveLength(1);
    expect(hub[0]!.priorAmountMinor).toBeNull();
  });
});

describe('sortAnalysisLinesByAmountDesc', () => {
  it('orders largest magnitude first, then newest date', () => {
    const sorted = sortAnalysisLinesByAmountDesc([
      line({ transactionId: 'a', amountMinor: 500, transactionDate: '2026-08-01' }),
      line({ transactionId: 'b', amountMinor: 2000, transactionDate: '2026-08-02' }),
      line({ transactionId: 'c', amountMinor: 2000, transactionDate: '2026-08-05' }),
      line({ transactionId: 'd', amountMinor: 100, transactionDate: '2026-08-10' }),
      line({
        transactionId: 'e',
        amountMinor: -9_000,
        transactionDate: '2026-08-03',
      }),
    ]);
    // |9000| first, then |2000| newest first, then smaller.
    expect(sorted.map((l) => l.transactionId)).toEqual([
      'e',
      'c',
      'b',
      'a',
      'd',
    ]);
  });

  it('same amount and date stay in stable id order', () => {
    const sorted = sortAnalysisLinesByAmountDesc([
      line({ transactionId: 'z', amountMinor: 500, transactionDate: '2026-08-01' }),
      line({ transactionId: 'a', amountMinor: 500, transactionDate: '2026-08-01' }),
      line({ transactionId: 'm', amountMinor: 500, transactionDate: '2026-08-01' }),
    ]);
    expect(sorted.map((l) => l.transactionId)).toEqual(['a', 'm', 'z']);
  });
});

describe('filterAnalysisLinesForCategoryPeriod', () => {
  it('keeps matching flow, category, subcategory, and period', () => {
    const lines = [
      line({
        transactionId: 'keep',
        type: 'expense',
        categoryId: 'c1',
        subcategoryId: 's1',
        amountMinor: 900,
        transactionDate: '2026-08-05',
      }),
      line({
        transactionId: 'wrong-sub',
        type: 'expense',
        categoryId: 'c1',
        subcategoryId: 's2',
        amountMinor: 100,
        transactionDate: '2026-08-05',
      }),
      line({
        transactionId: 'wrong-flow',
        type: 'income',
        categoryId: 'c1',
        subcategoryId: 's1',
        amountMinor: 500,
        transactionDate: '2026-08-05',
      }),
      line({
        transactionId: 'outside',
        type: 'expense',
        categoryId: 'c1',
        subcategoryId: 's1',
        amountMinor: 700,
        transactionDate: '2026-07-01',
      }),
    ];
    const filtered = filterAnalysisLinesForCategoryPeriod(lines, {
      flow: 'expense',
      categoryId: 'c1',
      subcategoryId: 's1',
      startIso: '2026-08-01',
      endIso: '2026-08-31',
    });
    expect(filtered.map((l) => l.transactionId)).toEqual(['keep']);
  });

  it('keeps lines on the inclusive start and end days', () => {
    const lines = [
      line({
        transactionId: 'start',
        type: 'expense',
        categoryId: 'c1',
        amountMinor: 100,
        transactionDate: '2026-08-01',
      }),
      line({
        transactionId: 'end',
        type: 'expense',
        categoryId: 'c1',
        amountMinor: 200,
        transactionDate: '2026-08-31',
      }),
      line({
        transactionId: 'before',
        type: 'expense',
        categoryId: 'c1',
        amountMinor: 300,
        transactionDate: '2026-07-31',
      }),
      line({
        transactionId: 'after',
        type: 'expense',
        categoryId: 'c1',
        amountMinor: 400,
        transactionDate: '2026-09-01',
      }),
    ];
    const filtered = filterAnalysisLinesForCategoryPeriod(lines, {
      flow: 'expense',
      categoryId: 'c1',
      startIso: '2026-08-01',
      endIso: '2026-08-31',
    });
    expect(filtered.map((l) => l.transactionId).sort()).toEqual(['end', 'start']);
  });

  it('investment flow keeps only investment-flagged expense lines', () => {
    const lines = [
      line({
        transactionId: 'sip',
        type: 'expense',
        categoryId: 'c1',
        categoryIsInvestment: true,
        amountMinor: 5000,
        transactionDate: '2026-08-05',
      }),
      line({
        transactionId: 'food',
        type: 'expense',
        categoryId: 'c1',
        categoryIsInvestment: false,
        amountMinor: 100,
        transactionDate: '2026-08-05',
      }),
    ];
    const inv = filterAnalysisLinesForCategoryPeriod(lines, {
      flow: 'investment',
      categoryId: 'c1',
      startIso: '2026-08-01',
      endIso: '2026-08-31',
    });
    expect(inv.map((l) => l.transactionId)).toEqual(['sip']);

    const exp = filterAnalysisLinesForCategoryPeriod(lines, {
      flow: 'expense',
      categoryId: 'c1',
      startIso: '2026-08-01',
      endIso: '2026-08-31',
    });
    expect(exp.map((l) => l.transactionId)).toEqual(['food']);
  });

  it('No subcategory id keeps only unsubbed lines', () => {
    const lines = [
      line({
        transactionId: 'bare',
        type: 'expense',
        categoryId: 'c1',
        subcategoryId: null,
        transactionDate: '2026-08-05',
      }),
      line({
        transactionId: 'subbed',
        type: 'expense',
        categoryId: 'c1',
        subcategoryId: 's1',
        subcategoryName: 'Groceries',
        transactionDate: '2026-08-05',
      }),
    ];
    const filtered = filterAnalysisLinesForCategoryPeriod(lines, {
      flow: 'expense',
      categoryId: 'c1',
      subcategoryId: ANALYSIS_NONE_SUBCATEGORY_ID,
      startIso: '2026-08-01',
      endIso: '2026-08-31',
    });
    expect(filtered.map((l) => l.transactionId)).toEqual(['bare']);
  });
});

describe('buildTrendSeries', () => {
  it('returns 4 points with I/E/Inv/T for each period', () => {
    const window = buildAnalysisWindow('month');
    const lines = [
      line({ type: 'income', amountMinor: 5000, transactionDate: window.periods[0].startIso }),
      line({ type: 'expense', amountMinor: 2000, transactionDate: window.periods[0].startIso }),
      line({
        type: 'expense',
        amountMinor: 1500,
        categoryIsInvestment: true,
        transactionId: 'tx-inv',
        transactionDate: window.periods[0].startIso,
      }),
    ];
    const series = buildTrendSeries(lines, window, 'a1');
    expect(series.length).toBe(4);
    expect(series[0].incomeMinor).toBe(5000);
    expect(series[0].expenseMinor).toBe(-2000);
    expect(series[0].investmentMinor).toBe(-1500);
    expect(series[0].transferMinor).toBe(0);
  });

  it('All-accounts transfer = 0', () => {
    const window = buildAnalysisWindow('month');
    const lines = [
      line({ type: 'transfer', amountMinor: 1000, transactionDate: window.periods[0].startIso }),
    ];
    const series = buildTrendSeries(lines, window, null);
    expect(series[0].transferMinor).toBe(0);
  });
});

describe('buildCompareRows', () => {
  it('computes P1, P2, net for summary rows', () => {
    const window = buildAnalysisWindow('month');
    const lines = [
      line({ type: 'income', amountMinor: 10000, transactionDate: window.periods[0].startIso }),
      line({ type: 'income', amountMinor: 8000, transactionDate: window.periods[1].startIso }),
      line({ type: 'expense', amountMinor: 3000, transactionDate: window.periods[0].startIso }),
      line({ type: 'expense', amountMinor: 2000, transactionDate: window.periods[1].startIso }),
    ];
    const rows = buildCompareRows(lines, window, 0, 1, 'a1');
    const income = rows.find((r) => r.kind === 'income')!;
    expect(income.p1Minor).toBe(10000);
    expect(income.p2Minor).toBe(8000);
    expect(income.netMinor).toBe(2000);

    const net = rows.find((r) => r.kind === 'net')!;
    expect(net.p1Minor).toBe(7000);
    expect(net.p2Minor).toBe(6000);
    expect(net.netMinor).toBe(1000);

    const inv = rows.find((r) => r.kind === 'investment')!;
    expect(inv.p1Minor).toBe(0);
    expect(inv.p2Minor).toBe(0);
  });

  it('includes investment summary row and nets I − E − Inv', () => {
    const window = buildAnalysisWindow('month');
    const lines = [
      line({
        type: 'income',
        amountMinor: 10000,
        transactionDate: window.periods[0].startIso,
      }),
      line({
        type: 'expense',
        amountMinor: 2000,
        categoryIsInvestment: false,
        transactionDate: window.periods[0].startIso,
      }),
      line({
        type: 'expense',
        amountMinor: 3000,
        categoryIsInvestment: true,
        transactionId: 'tx-inv',
        transactionDate: window.periods[0].startIso,
      }),
      line({
        type: 'income',
        amountMinor: 8000,
        transactionId: 'tx-i2',
        transactionDate: window.periods[1].startIso,
      }),
      line({
        type: 'expense',
        amountMinor: 1000,
        categoryIsInvestment: true,
        transactionId: 'tx-inv2',
        transactionDate: window.periods[1].startIso,
      }),
    ];
    const rows = buildCompareRows(lines, window, 0, 1, 'a1');
    const expense = rows.find((r) => r.kind === 'expense')!;
    const investment = rows.find((r) => r.kind === 'investment')!;
    const net = rows.find((r) => r.kind === 'net')!;
    expect(expense.p1Minor).toBe(-2000);
    expect(investment.p1Minor).toBe(-3000);
    expect(investment.p2Minor).toBe(-1000);
    // Cash-flow net = I + E + Inv
    expect(net.p1Minor).toBe(5000);
    expect(net.p2Minor).toBe(7000);
  });

  it('includes category expense rows (cash-flow signed)', () => {
    const window = buildAnalysisWindow('month');
    const lines = [
      line({ type: 'expense', amountMinor: 500, categoryName: 'Food', transactionDate: window.periods[0].startIso }),
      line({ type: 'expense', amountMinor: 300, categoryName: 'Food', transactionDate: window.periods[1].startIso }),
    ];
    const rows = buildCompareRows(lines, window, 0, 1, 'a1');
    const food = rows.find((r) => r.kind === 'category' && r.name === 'Food')!;
    expect(food.p1Minor).toBe(-500);
    expect(food.p2Minor).toBe(-300);
    expect(food.netMinor).toBe(-200);
  });

  it('does not throw when compare index is past a 1-period window (hub)', () => {
    const window = buildAnalysisWindow('month', 4, 1);
    expect(window.periods).toHaveLength(1);
    const lines = [
      line({
        type: 'expense',
        amountMinor: 500,
        transactionDate: window.periods[0]!.startIso,
      }),
    ];
    const rows = buildCompareRows(lines, window, 0, 1, 'a1');
    expect(rows.find((r) => r.kind === 'net')).toBeTruthy();
  });
});

describe('analysisDateOnly / analysisDateInRange', () => {
  it('strips time so inclusive end-of-period compares stay correct', () => {
    expect(analysisDateOnly('2026-08-31T18:30:00')).toBe('2026-08-31');
    expect(
      analysisDateInRange('2026-08-31T18:30:00', '2026-08-01', '2026-08-31'),
    ).toBe(true);
    // Raw timestamp string would fail lexicographic end compare without slice.
    expect('2026-08-31T18:30:00' <= '2026-08-31').toBe(false);
  });
});

describe('linesInAnalysisWindow', () => {
  it('keeps only lines inside oldest→newest period span', () => {
    const window = buildAnalysisWindow('month', 4, 2, 0);
    const newest = window.periods[0]!;
    const oldest = window.periods[1]!;
    const lines = [
      line({
        transactionId: 'in-new',
        transactionDate: newest.startIso,
        amountMinor: 100,
      }),
      line({
        transactionId: 'in-old',
        transactionDate: oldest.startIso,
        amountMinor: 200,
      }),
      line({
        transactionId: 'outside',
        // Far future — outside last-2 months
        transactionDate: '2099-01-01',
        amountMinor: 999,
      }),
    ];
    const inWin = linesInAnalysisWindow(lines, window);
    expect(inWin.map((l) => l.transactionId).sort()).toEqual([
      'in-new',
      'in-old',
    ]);
  });
});

describe('buildCalendarDayCells', () => {
  it('attributes lines with time suffixes to the correct day', () => {
    const cells = buildCalendarDayCells(
      [
        line({
          type: 'expense',
          amountMinor: 2500,
          transactionDate: '2026-08-15T09:00:00',
          categoryId: 'inv',
          categoryName: 'Investment',
          transactionId: 't-inv',
        }),
      ],
      2026,
      8,
      '2026-08-08',
    );
    const day = cells.find((c) => c.day === 15);
    // Expense spend → cash-flow outflow (−)
    expect(day?.outflowMinor).toBe(2500);
    expect(day?.netMinor).toBe(-2500);
  });

  it('treats negative expense (refund) as inflow, not abs-added expense', () => {
    const cells = buildCalendarDayCells(
      [
        line({
          type: 'expense',
          amountMinor: 10_000,
          transactionDate: '2026-08-08',
          transactionId: 't-spend',
        }),
        line({
          type: 'expense',
          amountMinor: -5_000,
          transactionDate: '2026-08-08',
          transactionId: 't-refund',
        }),
      ],
      2026,
      8,
      '2026-08-08',
    );
    const day = cells.find((c) => c.day === 8);
    // −100 + (+50 refund) → net −50; both legs shown as in/out
    expect(day?.outflowMinor).toBe(10_000);
    expect(day?.inflowMinor).toBe(5_000);
    expect(day?.netMinor).toBe(-5_000);
  });

  it('builds monthly grid with cash-flow signs; portfolio zeros transfers', () => {
    const year = 2026;
    const month = 8; // Aug 2026
    const todayIso = '2026-08-02';
    const lines = [
      line({ type: 'expense', amountMinor: 2450, transactionDate: '2026-08-01' }),
      line({ type: 'income', amountMinor: 85000, transactionDate: '2026-08-03' }),
      line({ type: 'transfer', amountMinor: 20000, transactionDate: '2026-08-02' }),
    ];
    const cells = buildCalendarDayCells(lines, year, month, todayIso, null);
    expect(cells.length).toBeGreaterThan(31);
    const day1 = cells.find((c) => c.day === 1)!;
    expect(day1.outflowMinor).toBe(2450);
    expect(day1.netMinor).toBe(-2450);
    const day3 = cells.find((c) => c.day === 3)!;
    expect(day3.inflowMinor).toBe(85000);
    expect(day3.netMinor).toBe(85000);
    const today = cells.find((c) => c.isToday)!;
    expect(today.day).toBe(2);
    // All accounts → transfer does not move portfolio cash flow
    expect(today.netMinor).toBe(0);
    expect(today.inflowMinor).toBe(0);
    expect(today.outflowMinor).toBe(0);
  });

  it('signs transfers for a single account (out − / in +)', () => {
    const lines = [
      line({
        type: 'transfer',
        amountMinor: 20_000,
        transactionDate: '2026-08-02',
        accountId: 'a1',
        counterAccountId: 'a2',
      }),
    ];
    const out = buildCalendarDayCells(lines, 2026, 8, '2026-08-02', 'a1');
    expect(out.find((c) => c.day === 2)?.netMinor).toBe(-20_000);
    const inn = buildCalendarDayCells(lines, 2026, 8, '2026-08-02', 'a2');
    expect(inn.find((c) => c.day === 2)?.netMinor).toBe(20_000);
  });

  it('shows empty cells', () => {
    const cells = buildCalendarDayCells([], 2026, 2, '2026-02-01');
    const nonEmpty = cells.filter((c) => !c.isEmpty);
    expect(nonEmpty.length).toBe(28);
    expect(
      nonEmpty.every(
        (c) =>
          c.netMinor === 0 &&
          c.inflowMinor === 0 &&
          c.outflowMinor === 0 &&
          c.incomeMinor === 0 &&
          c.expenseMinor === 0 &&
          c.investmentMinor === 0,
      ),
    ).toBe(true);
  });

  it('empty leading cells are marked isEmpty', () => {
    // Aug 2026 starts on Saturday (0 = Sun, so 6 = Sat → Mon-start = 5)
    const cells = buildCalendarDayCells([], 2026, 8, '2026-08-02');
    const leading = cells.slice(0, cells.findIndex((c) => c.day === 1));
    expect(leading.every((c) => c.isEmpty)).toBe(true);
  });

  it('splits type view buckets: income / expense / investment', () => {
    const cells = buildCalendarDayCells(
      [
        line({
          type: 'income',
          amountMinor: 1_16_41_400,
          transactionDate: '2026-08-06',
          transactionId: 't-inc',
        }),
        line({
          type: 'expense',
          amountMinor: 5_84_358,
          transactionDate: '2026-08-06',
          transactionId: 't-exp',
        }),
        line({
          type: 'expense',
          amountMinor: 15_000,
          categoryIsInvestment: true,
          transactionDate: '2026-08-06',
          transactionId: 't-inv',
        }),
      ],
      2026,
      8,
      '2026-08-06',
    );
    const day = cells.find((c) => c.day === 6);
    expect(day?.incomeMinor).toBe(1_16_41_400);
    expect(day?.expenseMinor).toBe(-5_84_358);
    expect(day?.investmentMinor).toBe(-15_000);
    expect(day?.inflowMinor).toBe(1_16_41_400);
    expect(day?.outflowMinor).toBe(5_84_358 + 15_000);
  });
});

describe('lineTouchesAccount', () => {
  it('matches primary and transfer counterparty', () => {
    const t = line({
      type: 'transfer',
      accountId: 'a1',
      counterAccountId: 'a2',
      counterAccountName: 'SBI',
    });
    expect(lineTouchesAccount(t, 'a1')).toBe(true);
    expect(lineTouchesAccount(t, 'a2')).toBe(true);
    expect(lineTouchesAccount(t, 'a3')).toBe(false);
  });
});

describe('filterAnalysisLinesHiddenArchived', () => {
  it('includes archived history by default', () => {
    const live = line({ accountId: 'live', accountArchived: false });
    const archived = line({
      accountId: 'old',
      accountArchived: true,
      transactionId: 'tx-old',
    });
    expect(filterAnalysisLinesHiddenArchived([live, archived], false)).toEqual([
      live,
      archived,
    ]);
  });

  it('drops archived pots and transfer counterparties together when hide is on', () => {
    const live = line({ accountId: 'live', accountArchived: false });
    const archived = line({
      accountId: 'old',
      accountArchived: true,
      transactionId: 'tx-old',
    });
    const transferTouch = line({
      type: 'transfer',
      accountId: 'live',
      accountArchived: false,
      counterAccountId: 'old',
      counterAccountArchived: true,
      transactionId: 'tx-tr',
    });
    expect(
      filterAnalysisLinesHiddenArchived(
        [live, archived, transferTouch],
        true,
      ).map((l) => l.transactionId),
    ).toEqual([live.transactionId]);
  });

  it('drops archived pots and archived lines together so cards add up', () => {
    const accounts = [
      { id: 'live', isArchived: false },
      { id: 'old', isArchived: true },
    ];
    const lines = [
      line({ accountId: 'live', accountArchived: false }),
      line({
        accountId: 'old',
        accountArchived: true,
        transactionId: 'tx-old',
      }),
    ];
    expect(filterAnalysisLinesHiddenArchived(lines, false)).toHaveLength(2);
    expect(accounts.map((a) => a.id)).toEqual(['live', 'old']);

    const hiddenAccounts = partitionAccountsByArchived(accounts).active;
    const hiddenLines = filterAnalysisLinesHiddenArchived(lines, true);
    expect(hiddenAccounts.map((a) => a.id)).toEqual(['live']);
    expect(hiddenLines.map((l) => l.transactionId)).toEqual([
      lines[0]!.transactionId,
    ]);
  });
});

describe('buildTagRankings / buildNameFieldRankings', () => {
  it('ranks tags for expense flow only', () => {
    const lines = [
      line({ type: 'expense', amountMinor: 500, tagNames: ['food'], transactionId: 't1' }),
      line({ type: 'expense', amountMinor: 300, tagNames: ['food', 'home'], transactionId: 't2' }),
      line({ type: 'income', amountMinor: 9000, tagNames: ['salary'], transactionId: 't3' }),
    ];
    const tags = buildTagRankings(lines, 'expense');
    expect(tags[0]).toEqual({ name: 'food', amountMinor: -800 });
    expect(tags.find((t) => t.name === 'salary')).toBeUndefined();
  });

  it('ranks payees for income flow', () => {
    const lines = [
      line({ type: 'income', amountMinor: 1000, payeeName: 'Client A', transactionId: 't1' }),
      line({ type: 'expense', amountMinor: 5000, payeeName: 'Client A', transactionId: 't2' }),
    ];
    const ranks = buildNameFieldRankings(lines, 'payeeName', 'income');
    expect(ranks).toEqual([{ name: 'Client A', amountMinor: 1000 }]);
  });

  it('includes No payee / No payment mode / No tags when includeEmpty', () => {
    const lines = [
      line({
        type: 'expense',
        amountMinor: 400,
        payeeName: null,
        paymentModeName: null,
        tagNames: [],
        transactionId: 't1',
      }),
      line({
        type: 'expense',
        amountMinor: 100,
        payeeName: 'Cafe',
        paymentModeName: 'UPI',
        tagNames: ['food'],
        transactionId: 't2',
      }),
    ];
    const payees = buildNameFieldRankings(lines, 'payeeName', 'expense', {
      includeEmpty: true,
    });
    const modes = buildNameFieldRankings(lines, 'paymentModeName', 'expense', {
      includeEmpty: true,
    });
    const tags = buildTagRankings(lines, 'expense', { includeEmpty: true });
    expect(payees.find((r) => r.name === 'No payee')?.amountMinor).toBe(-400);
    expect(modes.find((r) => r.name === 'No payment mode')?.amountMinor).toBe(
      -400,
    );
    expect(tags.find((r) => r.name === 'No tags')?.amountMinor).toBe(-400);
    expect(payees.find((r) => r.name === 'Cafe')?.amountMinor).toBe(-100);
  });
});

describe('filterAnalysisLinesForBreakdown', () => {
  const window = { startIso: daysAgo(30), endIso: daysAgo(0) };

  it('payee row keeps that payee, flow and window only', () => {
    const lines = [
      line({ transactionId: 'hit', payeeName: 'Cafe', amountMinor: 500 }),
      line({
        transactionId: 'other-payee',
        payeeName: 'Amazon',
        amountMinor: 9000,
      }),
      line({
        transactionId: 'other-flow',
        type: 'income',
        payeeName: 'Cafe',
        amountMinor: 9000,
      }),
      line({
        transactionId: 'outside',
        payeeName: 'Cafe',
        transactionDate: daysAgo(40),
      }),
    ];
    const rows = filterAnalysisLinesForBreakdown(lines, {
      dimension: 'payees',
      name: 'Cafe',
      flow: 'expense',
      ...window,
    });
    expect(rows.map((l) => l.transactionId)).toEqual(['hit']);
  });

  it('No payee / No payment mode rows keep only blank values', () => {
    const lines = [
      line({ transactionId: 'blank', payeeName: '  ', paymentModeName: null }),
      line({ transactionId: 'cafe', payeeName: 'Cafe', paymentModeName: 'UPI' }),
    ];
    const noPayee = filterAnalysisLinesForBreakdown(lines, {
      dimension: 'payees',
      name: 'No payee',
      flow: 'expense',
      ...window,
    });
    const noMode = filterAnalysisLinesForBreakdown(lines, {
      dimension: 'modes',
      name: 'No payment mode',
      flow: 'expense',
      ...window,
    });
    expect(noPayee.map((l) => l.transactionId)).toEqual(['blank']);
    expect(noMode.map((l) => l.transactionId)).toEqual(['blank']);
  });

  it('tag row matches any tag on the line (trimmed)', () => {
    const lines = [
      line({ transactionId: 'one', tagNames: [' food '] }),
      line({ transactionId: 'many', tagNames: ['home', 'food'] }),
      line({ transactionId: 'miss', tagNames: ['travel'] }),
    ];
    const rows = filterAnalysisLinesForBreakdown(lines, {
      dimension: 'tags',
      name: 'food',
      flow: 'expense',
      ...window,
    });
    expect(rows.map((l) => l.transactionId)).toEqual(['one', 'many']);
  });

  it('No tags row keeps only lines without tags', () => {
    const lines = [
      line({ transactionId: 'untagged', tagNames: [] }),
      line({ transactionId: 'tagged', tagNames: ['food'] }),
    ];
    const rows = filterAnalysisLinesForBreakdown(lines, {
      dimension: 'tags',
      name: 'No tags',
      flow: 'expense',
      ...window,
    });
    expect(rows.map((l) => l.transactionId)).toEqual(['untagged']);
  });

  it('payment mode row matches the mode name', () => {
    const lines = [
      line({ transactionId: 'upi', paymentModeName: 'UPI' }),
      line({ transactionId: 'card', paymentModeName: 'Card' }),
    ];
    const rows = filterAnalysisLinesForBreakdown(lines, {
      dimension: 'modes',
      name: 'UPI',
      flow: 'expense',
      ...window,
    });
    expect(rows.map((l) => l.transactionId)).toEqual(['upi']);
  });
});

describe('buildTopTransactions', () => {
  it('returns largest of selected type in newest period', () => {
    const window = buildAnalysisWindow('month');
    const lines = [
      line({ type: 'expense', amountMinor: 100, transactionId: 't1', transactionDate: window.periods[0].startIso }),
      line({ type: 'expense', amountMinor: 9000, transactionId: 't2', transactionDate: window.periods[0].startIso }),
      line({ type: 'expense', amountMinor: 500, transactionId: 't3', transactionDate: window.periods[1].startIso }),
      line({ type: 'income', amountMinor: 50000, transactionId: 't4', transactionDate: window.periods[0].startIso }),
      line({ type: 'transfer', amountMinor: 12000, transactionId: 't5', transactionDate: window.periods[0].startIso }),
    ];
    const topExp = buildTopTransactions(lines, window.periods[0]!, 'expense', 5);
    expect(topExp.length).toBe(2);
    expect(topExp[0]!.amountMinor).toBe(9000);
    const topXfer = buildTopTransactions(lines, window.periods[0]!, 'transfer', 5);
    expect(topXfer.map((t) => t.transactionId)).toEqual(['t5']);
    const topAll = buildTopTransactions(lines, window.periods[0]!, 'all', 5);
    expect(topAll.map((t) => t.transactionId)).toEqual(['t4', 't5', 't2', 't1']);
    // Legacy alias stays expense-only
    const legacy = buildTopSpends(lines, window.periods[0]!, 5);
    expect(legacy[0]!.amountMinor).toBe(9000);
  });
});

describe('cashbackReportSourceLines', () => {
  it('drops transfers; Transfer chip is All; Expense keeps expenses only', () => {
    const expense = line({ transactionId: 'e', type: 'expense' });
    const income = line({ transactionId: 'i', type: 'income' });
    const xfer = line({ transactionId: 't', type: 'transfer' });
    expect(
      cashbackReportSourceLines([expense, income, xfer], 'expense').map(
        (l) => l.transactionId,
      ),
    ).toEqual(['e']);
    expect(
      cashbackReportSourceLines([expense, income, xfer], 'transfer')
        .map((l) => l.transactionId)
        .sort(),
    ).toEqual(['e', 'i']);
  });
});

describe('cashbackEffectiveBp / formatCashbackReportRateLabel', () => {
  it.each([
    [500, 100, 500],
    [500, 25, 125],
    [500, 50, 250],
    [0, 25, 0],
    [100, 25, 25],
    [175, 25, 44],
  ])('%s bp × %s paise → effective %s bp', (bp, value, expected) => {
    expect(cashbackEffectiveBp(bp, value)).toBe(expected);
  });

  it('rounds .5 effective bp half away from zero', () => {
    // 1 bp × 50 paise / 100 = 0.5 → 1
    expect(cashbackEffectiveBp(1, 50)).toBe(1);
    expect(cashbackEffectiveBp(1, 49)).toBe(0);
  });

  it('labels none as No cashback and a rate as percent', () => {
    expect(formatCashbackReportRateLabel('none')).toBe('No cashback');
    expect(formatCashbackReportRateLabel(500)).toBe('5%');
    expect(formatCashbackReportRateLabel(0)).toBe('0%');
  });
});

describe('buildCashbackReport', () => {
  it('includes no-rate and 0% as distinct buckets; drops transfers', () => {
    const window = buildAnalysisWindow('month', 4, 1, 0);
    const day = window.periods[0]!.startIso;
    const lines = [
      line({
        transactionId: 'small',
        type: 'expense',
        amountMinor: 10_000,
        cashbackPercentBp: 100, // 1% → 100
        transactionDate: day,
      }),
      line({
        transactionId: 'big',
        type: 'expense',
        amountMinor: 100_000,
        cashbackPercentBp: 500, // 5% → 5000
        transactionDate: day,
      }),
      line({
        transactionId: 'zero',
        type: 'expense',
        amountMinor: 8_000,
        cashbackPercentBp: 0,
        transactionDate: day,
      }),
      line({
        transactionId: 'no-cb',
        type: 'expense',
        amountMinor: 50_000,
        cashbackPercentBp: null,
        transactionDate: day,
      }),
      line({
        transactionId: 'xfer',
        type: 'transfer',
        amountMinor: 50_000,
        cashbackPercentBp: 500,
        transactionDate: day,
      }),
    ];
    const report = buildCashbackReport(lines, window);
    expect(report.rows.map((r) => r.line.transactionId).sort()).toEqual([
      'big',
      'no-cb',
      'small',
      'zero',
    ]);
    expect(report.totalCashbackMinor).toBe(5100);
    expect(report.txnCount).toBe(4);
    expect(report.byRate).toEqual([
      { percentBp: 500, rewardPointValuePaise: 100, cashbackMinor: 5000, txnCount: 1 },
      { percentBp: 100, rewardPointValuePaise: 100, cashbackMinor: 100, txnCount: 1 },
      { percentBp: 0, rewardPointValuePaise: 100, cashbackMinor: 0, txnCount: 1 },
      { percentBp: null, rewardPointValuePaise: 100, cashbackMinor: 0, txnCount: 1 },
    ]);
  });

  it('merges same cashback % across accounts into one byRate row', () => {
    const window = buildAnalysisWindow('month', 4, 1, 0);
    const day = window.periods[0]!.startIso;
    // Account-wise masters can both define 5% — rollup keys by % only.
    const lines = [
      line({
        transactionId: 'a1',
        accountId: 'acc-a',
        type: 'expense',
        amountMinor: 10_000, // 5% → 500
        cashbackPercentBp: 500,
        transactionDate: day,
      }),
      line({
        transactionId: 'b1',
        accountId: 'acc-b',
        type: 'expense',
        amountMinor: 20_000, // 5% → 1000
        cashbackPercentBp: 500,
        transactionDate: day,
      }),
      line({
        transactionId: 'a2',
        accountId: 'acc-a',
        type: 'expense',
        amountMinor: 50_000, // 1% → 500
        cashbackPercentBp: 100,
        transactionDate: day,
      }),
    ];
    const report = buildCashbackReport(lines, window);
    expect(report.byRate).toHaveLength(2);
    expect(report.byRate[0]).toEqual({
      percentBp: 500,
      rewardPointValuePaise: 100,
      cashbackMinor: 1500,
      txnCount: 2,
    });
    expect(report.byRate[1]).toEqual({
      percentBp: 100,
      rewardPointValuePaise: 100,
      cashbackMinor: 500,
      txnCount: 1,
    });
    expect(report.totalCashbackMinor).toBe(2000);
    expect(report.txnCount).toBe(3);
  });

  it('dedupes the same transactionId so earn is not double-counted', () => {
    const window = buildAnalysisWindow('month', 4, 1, 0);
    const day = window.periods[0]!.startIso;
    const lines = [
      line({
        transactionId: 'dup',
        type: 'expense',
        amountMinor: 10_000,
        cashbackPercentBp: 500,
        transactionDate: day,
      }),
      line({
        transactionId: 'dup',
        type: 'expense',
        amountMinor: 10_000,
        cashbackPercentBp: 500,
        transactionDate: day,
      }),
    ];
    const report = buildCashbackReport(lines, window);
    expect(report.txnCount).toBe(1);
    expect(report.totalCashbackMinor).toBe(500);
    expect(report.byRate).toEqual([
      {
        percentBp: 500,
        rewardPointValuePaise: 100,
        cashbackMinor: 500,
        txnCount: 1,
      },
    ]);
  });

  it('nets refund cashback (negative) into totals', () => {
    const window = buildAnalysisWindow('month', 4, 1, 0);
    const day = window.periods[0]!.startIso;
    const lines = [
      line({
        transactionId: 'spend',
        type: 'expense',
        amountMinor: 10_000,
        cashbackPercentBp: 500, // +500
        transactionDate: day,
      }),
      line({
        transactionId: 'refund',
        type: 'expense',
        amountMinor: -4_000,
        cashbackPercentBp: 500, // −200
        transactionDate: day,
      }),
    ];
    const report = buildCashbackReport(lines, window);
    expect(report.txnCount).toBe(2);
    expect(report.totalCashbackMinor).toBe(300);
    expect(report.byRate).toEqual([
      {
        percentBp: 500,
        rewardPointValuePaise: 100,
        cashbackMinor: 300,
        txnCount: 2,
      },
    ]);
  });

  it('keeps every cashback row (no silent 40 cap); totals stay on the full set', () => {
    const window = buildAnalysisWindow('month', 4, 1, 0);
    const day = window.periods[0]!.startIso;
    const lines = Array.from({ length: 45 }, (_, i) =>
      line({
        transactionId: `cb-${i}`,
        type: 'expense',
        amountMinor: 10_000,
        cashbackPercentBp: 100,
        transactionDate: day,
      }),
    );
    const report = buildCashbackReport(lines, window);
    expect(report.rows).toHaveLength(45);
    expect(report.txnCount).toBe(45);
    expect(report.totalCashbackMinor).toBe(45 * 100);
  });

  it('lists newest date first (not largest earn)', () => {
    const window = buildAnalysisWindow('month', 4, 1, 0);
    const start = window.periods[0]!.startIso;
    const later = window.periods[0]!.endIso;
    const lines = [
      line({
        transactionId: 'old-big',
        type: 'expense',
        amountMinor: 100_000,
        cashbackPercentBp: 500,
        transactionDate: start,
      }),
      line({
        transactionId: 'new-small',
        type: 'expense',
        amountMinor: 10_000,
        cashbackPercentBp: 100,
        transactionDate: later,
      }),
    ];
    const report = buildCashbackReport(lines, window);
    expect(report.rows.map((r) => r.line.transactionId)).toEqual([
      'new-small',
      'old-big',
    ]);
  });

  it('filterCashbackReport keeps summary + list on the selected rates', () => {
    const window = buildAnalysisWindow('month', 4, 1, 0);
    const day = window.periods[0]!.startIso;
    const report = buildCashbackReport(
      [
        line({
          transactionId: 'five',
          cashbackPercentBp: 500,
          amountMinor: 10_000,
          transactionDate: day,
        }),
        line({
          transactionId: 'none',
          cashbackPercentBp: null,
          amountMinor: 20_000,
          transactionDate: day,
        }),
        line({
          transactionId: 'zero',
          cashbackPercentBp: 0,
          amountMinor: 8_000,
          transactionDate: day,
        }),
      ],
      window,
    );
    expect(filterCashbackReport(report, []).txnCount).toBe(3);
    const onlyNone = filterCashbackReport(report, ['none']);
    expect(onlyNone.rows.map((r) => r.line.transactionId)).toEqual(['none']);
    expect(onlyNone.byRate).toEqual([
      {
        percentBp: null,
        rewardPointValuePaise: 100,
        cashbackMinor: 0,
        txnCount: 1,
      },
    ]);
    const mix = filterCashbackReport(report, [500, 'none']);
    expect(mix.txnCount).toBe(2);
    expect(mix.totalCashbackMinor).toBe(500);
  });

  it('two 5% pairs (₹0.50 / ₹0.25) never merge; ₹0.50 leads with the flag-on sort', () => {
    const window = buildAnalysisWindow('month', 4, 1, 0);
    const day = window.periods[0]!.startIso;
    const report = buildCashbackReport(
      [
        line({
          transactionId: 'p25',
          cashbackPercentBp: 500,
          rewardPointValuePaise: 25,
          amountMinor: 10_000, // 5% × 0.25 → 125
          transactionDate: day,
        }),
        line({
          transactionId: 'p50',
          cashbackPercentBp: 500,
          rewardPointValuePaise: 50,
          amountMinor: 10_000, // 5% × 0.50 → 250
          transactionDate: day,
        }),
      ],
      window,
      { rewardConversionSort: true },
    );
    expect(report.byRate).toEqual([
      {
        percentBp: 500,
        rewardPointValuePaise: 50,
        cashbackMinor: 250,
        txnCount: 1,
      },
      {
        percentBp: 500,
        rewardPointValuePaise: 25,
        cashbackMinor: 125,
        txnCount: 1,
      },
    ]);
  });

  it('flag-on sort is % + effective first even when every value is ₹1.00', () => {
    const window = buildAnalysisWindow('month', 4, 1, 0);
    const day = window.periods[0]!.startIso;
    const lines = [
      line({
        transactionId: 'one',
        cashbackPercentBp: 100,
        amountMinor: 1_000_000, // 1% → ₹100.00
        transactionDate: day,
      }),
      line({
        transactionId: 'five',
        cashbackPercentBp: 500,
        amountMinor: 10_000, // 5% → ₹5.00
        transactionDate: day,
      }),
    ];
    const conversionSorted = buildCashbackReport(lines, window, {
      rewardConversionSort: true,
    });
    expect(conversionSorted.byRate.map((r) => r.percentBp)).toEqual([
      500, 100,
    ]);
    // Omitted option = today's |₹|-first order (locked exception only flag-on).
    const legacySorted = buildCashbackReport(lines, window);
    expect(legacySorted.byRate.map((r) => r.percentBp)).toEqual([100, 500]);
  });

  it('flag-on sort keeps 0% below positives and No cashback last', () => {
    const window = buildAnalysisWindow('month', 4, 1, 0);
    const day = window.periods[0]!.startIso;
    const report = buildCashbackReport(
      [
        line({
          transactionId: 'none',
          cashbackPercentBp: null,
          amountMinor: 500_000,
          transactionDate: day,
        }),
        line({
          transactionId: 'zero',
          cashbackPercentBp: 0,
          amountMinor: 500_000,
          transactionDate: day,
        }),
        line({
          transactionId: 'five',
          cashbackPercentBp: 500,
          amountMinor: 1_000,
          transactionDate: day,
        }),
      ],
      window,
      { rewardConversionSort: true },
    );
    expect(report.byRate.map((r) => r.percentBp)).toEqual([500, 0, null]);
  });

  it('filterCashbackReport: nominal % keeps every conversion, pair keeps exactly it', () => {
    const window = buildAnalysisWindow('month', 4, 1, 0);
    const day = window.periods[0]!.startIso;
    const report = buildCashbackReport(
      [
        line({
          transactionId: 'p50',
          cashbackPercentBp: 500,
          rewardPointValuePaise: 50,
          amountMinor: 10_000,
          transactionDate: day,
        }),
        line({
          transactionId: 'p25',
          cashbackPercentBp: 500,
          rewardPointValuePaise: 25,
          amountMinor: 10_000,
          transactionDate: day,
        }),
      ],
      window,
      { rewardConversionSort: true },
    );
    const nominal = filterCashbackReport(report, [500], {
      rewardConversionSort: true,
    });
    expect(nominal.rows.map((r) => r.line.transactionId).sort()).toEqual([
      'p25',
      'p50',
    ]);
    expect(nominal.byRate).toHaveLength(2);
    const pair = filterCashbackReport(
      report,
      [{ percentBp: 500, rewardPointValuePaise: 25 }],
      { rewardConversionSort: true },
    );
    expect(pair.rows.map((r) => r.line.transactionId)).toEqual(['p25']);
    expect(pair.totalCashbackMinor).toBe(125);
  });

  it('rollupCashbackByNominalRate merges conversions into one 5% row', () => {
    const window = buildAnalysisWindow('month', 4, 1, 0);
    const day = window.periods[0]!.startIso;
    const report = buildCashbackReport(
      [
        line({
          transactionId: 'p50',
          cashbackPercentBp: 500,
          rewardPointValuePaise: 50,
          amountMinor: 10_000,
          transactionDate: day,
        }),
        line({
          transactionId: 'p25',
          cashbackPercentBp: 500,
          rewardPointValuePaise: 25,
          amountMinor: 10_000,
          transactionDate: day,
        }),
      ],
      window,
      { rewardConversionSort: true },
    );
    expect(rollupCashbackByNominalRate(report.byRate)).toEqual([
      { percentBp: 500, cashbackMinor: 375, txnCount: 2 },
    ]);
  });
});

describe('buildTransferList', () => {
  it('dedupes by transactionId and stays in window', () => {
    const window = buildAnalysisWindow('month');
    const lines = [
      line({
        type: 'transfer',
        amountMinor: 2000,
        transactionId: 'xfer1',
        transactionDate: window.periods[0].startIso,
        accountId: 'a1',
        counterAccountId: 'a2',
      }),
      line({
        type: 'expense',
        amountMinor: 100,
        transactionId: 'exp1',
        transactionDate: window.periods[0].startIso,
      }),
    ];
    const list = buildTransferList(lines, window);
    expect(list.length).toBe(1);
    expect(list[0].transactionId).toBe('xfer1');
  });
});

describe('formatCompactMoneyMinor', () => {
  it('abbreviates major units from minor', () => {
    // 150000 minor = ₹1,500.00 → 1.5k
    expect(formatCompactMoneyMinor(150_000, '₹')).toBe('₹1.5k');
    // 1_00_00_000 major = 1Cr → 1_00_00_000 * 100 minor
    expect(formatCompactMoneyMinor(1_00_00_000 * 100, '₹')).toBe('₹1Cr');
  });
});

describe('unused hub ranking helpers (M5-06)', () => {
  it('are not exported; hub uses hubCategoryRowsFromMatrix', () => {
    expect(analysisApi).not.toHaveProperty('buildTopCategoryRankings');
    expect(analysisApi).not.toHaveProperty('buildTopChanges');
  });
});
