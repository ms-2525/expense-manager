import {
  classifyReportingFlow,
  foldReportingFlowTotals,
  reportingLineMatchesFlow,
  type ReportingFlowLine,
} from '../reportingFlow';

describe('classifyReportingFlow', () => {
  it('maps all four outcomes', () => {
    expect(classifyReportingFlow('income', false)).toBe('income');
    expect(classifyReportingFlow('income', true)).toBe('income');
    expect(classifyReportingFlow('expense', false)).toBe('expense');
    expect(classifyReportingFlow('expense', true)).toBe('investment');
    expect(classifyReportingFlow('transfer', false)).toBe('transfer');
    expect(classifyReportingFlow('transfer', true)).toBe('transfer');
  });

  it('treats missing flag as lifestyle expense', () => {
    expect(classifyReportingFlow('expense', undefined)).toBe('expense');
    expect(classifyReportingFlow('expense', null)).toBe('expense');
  });
});

describe('foldReportingFlowTotals', () => {
  const lines: ReportingFlowLine[] = [
    { type: 'income', amountMinor: 10_000 },
    { type: 'expense', amountMinor: 3_000, categoryIsInvestment: false },
    { type: 'expense', amountMinor: 2_000, categoryIsInvestment: true },
    { type: 'transfer', amountMinor: 500 },
  ];

  it('produces income / expense / investment / transfer minors + counts', () => {
    const t = foldReportingFlowTotals(lines);
    expect(t.incomeMinor).toBe(10_000);
    expect(t.incomeCount).toBe(1);
    expect(t.expenseMinor).toBe(3_000);
    expect(t.expenseCount).toBe(1);
    expect(t.investmentMinor).toBe(2_000);
    expect(t.investmentCount).toBe(1);
    expect(t.transferMinor).toBe(500);
    expect(t.transferCount).toBe(1);
  });

  it('E1: expense + investment === sum of all expense-type amounts', () => {
    const t = foldReportingFlowTotals(lines);
    const expenseTypeSum = lines
      .filter((l) => l.type === 'expense')
      .reduce((s, l) => s + l.amountMinor, 0);
    expect(t.expenseMinor + t.investmentMinor).toBe(expenseTypeSum);
  });

  it('R1: negative investment reduces investment, not income', () => {
    const t = foldReportingFlowTotals([
      { type: 'expense', amountMinor: 5_000, categoryIsInvestment: true },
      { type: 'expense', amountMinor: -1_500, categoryIsInvestment: true },
      { type: 'income', amountMinor: 100 },
    ]);
    expect(t.investmentMinor).toBe(3_500);
    expect(t.incomeMinor).toBe(100);
    expect(t.expenseMinor).toBe(0);
  });

  it('flag does not move income or transfer amounts', () => {
    const t = foldReportingFlowTotals([
      { type: 'income', amountMinor: 9_000, categoryIsInvestment: true },
      { type: 'transfer', amountMinor: 400, categoryIsInvestment: true },
    ]);
    expect(t.incomeMinor).toBe(9_000);
    expect(t.transferMinor).toBe(400);
    expect(t.investmentMinor).toBe(0);
    expect(t.expenseMinor).toBe(0);
  });

  it('all lifestyle expense → investment empty', () => {
    const t = foldReportingFlowTotals([
      { type: 'expense', amountMinor: 100 },
      { type: 'expense', amountMinor: 200, categoryIsInvestment: false },
    ]);
    expect(t.expenseMinor).toBe(300);
    expect(t.investmentMinor).toBe(0);
  });

  it('all investment expense → expense empty', () => {
    const t = foldReportingFlowTotals([
      { type: 'expense', amountMinor: 100, categoryIsInvestment: true },
      { type: 'expense', amountMinor: 200, categoryIsInvestment: true },
    ]);
    expect(t.expenseMinor).toBe(0);
    expect(t.investmentMinor).toBe(300);
  });

  it('zero amounts still count', () => {
    const t = foldReportingFlowTotals([
      { type: 'expense', amountMinor: 0, categoryIsInvestment: true },
    ]);
    expect(t.investmentMinor).toBe(0);
    expect(t.investmentCount).toBe(1);
  });

  it('mixed refunds keep E1 identity (lifestyle + investment)', () => {
    const mixed: ReportingFlowLine[] = [
      { type: 'expense', amountMinor: 10_000, categoryIsInvestment: false },
      { type: 'expense', amountMinor: -2_000, categoryIsInvestment: false },
      { type: 'expense', amountMinor: 5_000, categoryIsInvestment: true },
      { type: 'expense', amountMinor: -500, categoryIsInvestment: true },
    ];
    const t = foldReportingFlowTotals(mixed);
    expect(t.expenseMinor).toBe(8_000);
    expect(t.investmentMinor).toBe(4_500);
    const expenseTypeSum = mixed.reduce((s, l) => s + l.amountMinor, 0);
    expect(t.expenseMinor + t.investmentMinor).toBe(expenseTypeSum);
  });
});

describe('reportingLineMatchesFlow', () => {
  it('filters investment vs expense', () => {
    const inv: ReportingFlowLine = {
      type: 'expense',
      amountMinor: 1,
      categoryIsInvestment: true,
    };
    const exp: ReportingFlowLine = {
      type: 'expense',
      amountMinor: 1,
      categoryIsInvestment: false,
    };
    expect(reportingLineMatchesFlow(inv, 'investment')).toBe(true);
    expect(reportingLineMatchesFlow(inv, 'expense')).toBe(false);
    expect(reportingLineMatchesFlow(exp, 'expense')).toBe(true);
    expect(reportingLineMatchesFlow(exp, 'investment')).toBe(false);
  });
});
