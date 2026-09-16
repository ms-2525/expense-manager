import {
  buildCategoryMatrix,
  buildAnalysisWindow,
  buildInvestmentCategoryMatrix,
  computeInvestmentInflowOutflowTotals,
  filterAnalysisLinesForInvestmentView,
  transformCategoryMatrixForInvestmentView,
} from '@/domain/analysis';
import type { AnalysisLine } from '@/domain/analysis/lines';

function line(overrides: Partial<AnalysisLine> = {}): AnalysisLine {
  return {
    transactionId: 'tx1',
    transactionDate: '2026-01-15',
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
    categoryName: 'Cat',
    categoryIcon: null,
    categoryIsInvestment: true,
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

describe('investment report', () => {
  it('computeInvestmentInflowOutflowTotals splits sign on investment lines', () => {
    const window = buildAnalysisWindow('month');
    const day = window.periods[0]!.startIso;
    const totals = computeInvestmentInflowOutflowTotals(
      [
        line({
          type: 'expense',
          amountMinor: 10_000,
          categoryIsInvestment: true,
          transactionDate: day,
        }),
        line({
          type: 'expense',
          amountMinor: -2_000,
          categoryIsInvestment: true,
          transactionId: 'tx-refund',
          transactionDate: day,
        }),
        line({
          type: 'expense',
          amountMinor: 500,
          categoryIsInvestment: false,
          transactionId: 'tx-food',
          transactionDate: day,
        }),
      ],
      window,
    );
    expect(totals.outflowMinor).toBe(-10_000);
    expect(totals.inflowMinor).toBe(2_000);
  });

  it('filterAnalysisLinesForInvestmentView splits mixed month lines', () => {
    const window = buildAnalysisWindow('month');
    const day = window.periods[0]!.startIso;
    const lines = [
      line({
        type: 'expense',
        amountMinor: 10_000,
        categoryId: 'c-sip',
        categoryName: 'SIP',
        categoryIsInvestment: true,
        transactionDate: day,
      }),
      line({
        type: 'expense',
        amountMinor: -3_000,
        categoryId: 'c-sip',
        categoryName: 'SIP',
        categoryIsInvestment: true,
        transactionId: 'tx2',
        transactionDate: day,
      }),
    ];
    const outLines = filterAnalysisLinesForInvestmentView(lines, 'outflows');
    expect(outLines.length).toBe(1);
    expect(outLines[0]!.amountMinor).toBe(10_000);

    const inLines = filterAnalysisLinesForInvestmentView(lines, 'inflows');
    expect(inLines.length).toBe(1);
    expect(inLines[0]!.amountMinor).toBe(-3_000);

    const matrix = buildInvestmentCategoryMatrix(lines, window, 'outflows');
    expect(matrix[0]!.amounts[0]).toBe(-10_000);
    expect(matrix[0]!.rowTotal).toBe(-10_000);

    const inMatrix = buildInvestmentCategoryMatrix(lines, window, 'inflows');
    expect(inMatrix[0]!.amounts[0]).toBe(3_000);
  });

  it('buildInvestmentCategoryMatrix applies view transform', () => {
    const window = buildAnalysisWindow('month');
    const day = window.periods[0]!.startIso;
    const matrix = buildInvestmentCategoryMatrix(
      [
        line({
          type: 'expense',
          amountMinor: 5_000,
          categoryId: 'c-fd',
          categoryName: 'FD',
          categoryIsInvestment: true,
          transactionDate: day,
        }),
      ],
      window,
      'outflows',
    );
    expect(matrix[0]!.rowTotal).toBe(-5_000);
  });

  it('net view keeps mixed inflow+outflow; empty window is zeros', () => {
    const window = buildAnalysisWindow('month');
    const day = window.periods[0]!.startIso;
    const lines = [
      line({
        type: 'expense',
        amountMinor: 8_000,
        categoryIsInvestment: true,
        transactionDate: day,
      }),
      line({
        type: 'expense',
        amountMinor: -3_000,
        categoryIsInvestment: true,
        transactionId: 'tx-in',
        transactionDate: day,
      }),
    ];
    expect(filterAnalysisLinesForInvestmentView(lines, 'net')).toHaveLength(2);
    const net = buildInvestmentCategoryMatrix(lines, window, 'net');
    expect(net[0]!.rowTotal).toBe(-5_000);

    const empty = computeInvestmentInflowOutflowTotals([], window);
    expect(empty).toEqual({ inflowMinor: 0, outflowMinor: 0 });
  });

  it('transformCategoryMatrixForInvestmentView drops zero-activity rows and keeps leftover subs', () => {
    const window = buildAnalysisWindow('month', 4, 2, 0);
    expect(window.periods).toHaveLength(2);
    const newer = window.periods[0]!.startIso;
    const older = window.periods[1]!.startIso;
    const lines = [
      line({
        transactionId: 'sip-out',
        type: 'expense',
        amountMinor: 10_000,
        categoryId: 'c-sip',
        categoryName: 'SIP',
        subcategoryId: 's-elss',
        subcategoryName: 'ELSS',
        categoryIsInvestment: true,
        transactionDate: newer,
      }),
      line({
        transactionId: 'sip-in',
        type: 'expense',
        amountMinor: -4_000,
        categoryId: 'c-sip',
        categoryName: 'SIP',
        subcategoryId: 's-elss',
        subcategoryName: 'ELSS',
        categoryIsInvestment: true,
        transactionDate: older,
      }),
      line({
        transactionId: 'only-in',
        type: 'expense',
        amountMinor: -2_000,
        categoryId: 'c-fd',
        categoryName: 'FD',
        categoryIsInvestment: true,
        transactionDate: newer,
      }),
    ];
    const netMatrix = buildCategoryMatrix(lines, window, 'investment');
    const outflows = transformCategoryMatrixForInvestmentView(
      netMatrix,
      'outflows',
    );
    expect(outflows.map((r) => r.categoryId)).toEqual(['c-sip']);
    expect(outflows[0]!.rowTotal).toBe(-10_000);
    expect(outflows[0]!.subRows).toHaveLength(1);

    const inflows = transformCategoryMatrixForInvestmentView(
      netMatrix,
      'inflows',
    );
    expect(inflows.map((r) => r.categoryId).sort()).toEqual(['c-fd', 'c-sip']);

    expect(transformCategoryMatrixForInvestmentView(netMatrix, 'net')).toEqual(
      netMatrix,
    );
  });
});
