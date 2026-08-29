import { buildExportSummary, emptyTypeCounts } from '../exportCounts';

const accounts = [
  { id: 'a1', name: 'Bank', icon: null, type: 'Bank' },
  { id: 'a2', name: 'Cash', icon: null, type: 'Cash' },
];

describe('buildExportSummary', () => {
  it('aggregates grand and per-account I/E/T counts', () => {
    const summary = buildExportSummary(
      [
        { type: 'expense', outflowAccountId: 'a1', inflowAccountId: null },
        { type: 'income', outflowAccountId: null, inflowAccountId: 'a1' },
        {
          type: 'transfer',
          outflowAccountId: 'a1',
          inflowAccountId: 'a2',
        },
        { type: 'expense', outflowAccountId: 'a2', inflowAccountId: null },
      ],
      accounts,
    );

    expect(summary.grand).toEqual({
      income: 1,
      expense: 2,
      investment: 0,
      transfer: 1,
      total: 4,
    });

    const bank = summary.byAccount.find((a) => a.accountId === 'a1');
    const cash = summary.byAccount.find((a) => a.accountId === 'a2');
    expect(bank).toMatchObject({
      income: 1,
      expense: 1,
      investment: 0,
      transfer: 1,
      rowTotal: 3,
    });
    expect(cash).toMatchObject({
      income: 0,
      expense: 1,
      investment: 0,
      transfer: 1,
      rowTotal: 2,
    });
  });

  it('omits accounts with zero participation', () => {
    const summary = buildExportSummary(
      [{ type: 'income', outflowAccountId: null, inflowAccountId: 'a1' }],
      accounts,
    );
    expect(summary.byAccount.map((a) => a.accountId)).toEqual(['a1']);
  });

  it('emptyTypeCounts is zeros', () => {
    expect(emptyTypeCounts()).toEqual({
      income: 0,
      expense: 0,
      investment: 0,
      transfer: 0,
      total: 0,
    });
  });

  it('splits investment-flagged expenses from lifestyle Exp', () => {
    const summary = buildExportSummary(
      [
        {
          type: 'expense',
          outflowAccountId: 'a1',
          inflowAccountId: null,
          categoryIsInvestment: true,
        },
        {
          type: 'expense',
          outflowAccountId: 'a1',
          inflowAccountId: null,
        },
      ],
      accounts,
    );
    expect(summary.grand).toEqual({
      income: 0,
      expense: 1,
      investment: 1,
      transfer: 0,
      total: 2,
    });
    expect(summary.byAccount[0]).toMatchObject({
      expense: 1,
      investment: 1,
      rowTotal: 2,
    });
  });
});
