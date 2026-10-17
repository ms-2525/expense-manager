import {
  aggregateAccountPeriodStats,
  aggregatePeriodStatsByAccount,
  emptyLedgerPeriodTotals,
  globalListDayDeltaMinor,
  globalListDayTotalsFromSignedRows,
  listScopeDayDeltaMinor,
  summarizeGlobalListTotals,
  summarizeLedgerLines,
  totalsByIsoDate,
  totalsByYearMonth,
  yearMonthFromIsoDate,
  type AccountPeriodStatInput,
} from '../ledgerPeriodStats';

describe('ledgerPeriodStats', () => {
  it('sums signed deltas by type and net', () => {
    const t = summarizeLedgerLines([
      { type: 'income', deltaMinor: 10_000 },
      { type: 'expense', deltaMinor: -3_000 },
      { type: 'transfer', deltaMinor: -5_000 },
      { type: 'expense', deltaMinor: 500 }, // refund / signed
    ]);
    expect(t.incomeMinor).toBe(10_000);
    expect(t.incomeCount).toBe(1);
    expect(t.expenseMinor).toBe(-2_500);
    expect(t.expenseCount).toBe(2);
    expect(t.investmentMinor).toBe(0);
    expect(t.investmentCount).toBe(0);
    expect(t.transferMinor).toBe(-5_000);
    expect(t.transferCount).toBe(1);
    expect(t.netMinor).toBe(2_500);
    expect(t.netCount).toBe(4);
  });

  it('splits investment expenses out of lifestyle expense', () => {
    const t = summarizeLedgerLines([
      { type: 'expense', deltaMinor: -1_000 },
      {
        type: 'expense',
        deltaMinor: -4_000,
        categoryIsInvestment: true,
      },
      {
        type: 'expense',
        deltaMinor: 200,
        categoryIsInvestment: true,
      }, // investment refund
      { type: 'income', deltaMinor: 500, categoryIsInvestment: true }, // flag ignored
    ]);
    expect(t.expenseMinor).toBe(-1_000);
    expect(t.expenseCount).toBe(1);
    expect(t.investmentMinor).toBe(-3_800);
    expect(t.investmentCount).toBe(2);
    expect(t.incomeMinor).toBe(500);
    expect(t.incomeCount).toBe(1);
    expect(t.netMinor).toBe(-4_300);
    expect(t.netCount).toBe(4);
  });

  it('empty is zeros', () => {
    expect(emptyLedgerPeriodTotals()).toEqual({
      expenseMinor: 0,
      investmentMinor: 0,
      incomeMinor: 0,
      transferMinor: 0,
      netMinor: 0,
      expenseCount: 0,
      investmentCount: 0,
      incomeCount: 0,
      transferCount: 0,
      netCount: 0,
    });
  });

  it('yearMonthFromIsoDate', () => {
    expect(yearMonthFromIsoDate('2026-07-22')).toBe('2026-07');
  });

  it('totalsByIsoDate groups full days', () => {
    const map = totalsByIsoDate([
      { transactionDate: '2026-07-22', type: 'expense', deltaMinor: -100 },
      { transactionDate: '2026-07-22', type: 'income', deltaMinor: 500 },
      { transactionDate: '2026-07-21', type: 'transfer', deltaMinor: -50 },
    ]);
    expect(map.get('2026-07-22')?.netMinor).toBe(400);
    expect(map.get('2026-07-22')?.netCount).toBe(2);
    expect(map.get('2026-07-21')?.transferMinor).toBe(-50);
  });

  it('globalListDayDeltaMinor zeros transfers for multi-account day net', () => {
    expect(globalListDayDeltaMinor('transfer', 50_000)).toBe(0);
    expect(globalListDayDeltaMinor('expense', -10_000)).toBe(-10_000);
    expect(globalListDayDeltaMinor('income', 5_000)).toBe(5_000);

    const map = totalsByIsoDate([
      {
        transactionDate: '2026-07-22',
        type: 'expense',
        deltaMinor: globalListDayDeltaMinor('expense', -10_000),
      },
      {
        transactionDate: '2026-07-22',
        type: 'transfer',
        deltaMinor: globalListDayDeltaMinor('transfer', 50_000),
      },
      {
        transactionDate: '2026-07-22',
        type: 'income',
        deltaMinor: globalListDayDeltaMinor('income', 2_000),
      },
    ]);
    expect(map.get('2026-07-22')?.netMinor).toBe(-8_000);
    expect(map.get('2026-07-22')?.transferCount).toBe(1);
    expect(map.get('2026-07-22')?.netCount).toBe(3);
    expect(map.get('2026-07-22')?.transferMinor).toBe(0);
  });

  it('keeps a ₹50 transfer outflow on account A and wallet-neutral on all accounts', () => {
    const rupee50 = 5_000;
    const signedOutflow = -rupee50;
    const date = '2026-10-17';

    const accountA = listScopeDayDeltaMinor(
      { accountId: 'A' },
      'transfer',
      signedOutflow,
    );
    const allAccounts = listScopeDayDeltaMinor(
      { accountId: null },
      'transfer',
      rupee50,
    );

    expect(accountA).toBe(signedOutflow);
    expect(allAccounts).toBe(globalListDayDeltaMinor('transfer', rupee50));
    expect(allAccounts).toBe(0);
    expect(accountA).not.toBe(allAccounts);

    const accountDay = totalsByIsoDate([
      { transactionDate: date, type: 'transfer', deltaMinor: accountA },
    ]).get(date);
    const allDay = totalsByIsoDate([
      { transactionDate: date, type: 'transfer', deltaMinor: allAccounts },
    ]).get(date);
    expect(accountDay?.netMinor).toBe(signedOutflow);
    expect(allDay?.netMinor).toBe(0);
    expect(accountDay?.netMinor).not.toBe(allDay?.netMinor);
  });

  it('globalListDayTotalsFromSignedRows uses the full day, not a page slice', () => {
    const fullDay = [
      {
        transactionDate: '2026-08-10',
        type: 'expense' as const,
        amountMinor: -1_000,
      },
      {
        transactionDate: '2026-08-10',
        type: 'expense' as const,
        amountMinor: -2_000,
      },
      {
        transactionDate: '2026-08-10',
        type: 'transfer' as const,
        amountMinor: 50_000,
      },
    ];
    const pageSlice = fullDay.slice(0, 1);
    expect(globalListDayTotalsFromSignedRows(pageSlice).get('2026-08-10')?.netMinor).toBe(
      -1_000,
    );
    const full = globalListDayTotalsFromSignedRows(fullDay).get('2026-08-10');
    expect(full?.netMinor).toBe(-3_000);
    expect(full?.netCount).toBe(3);
    expect(full?.transferCount).toBe(1);
  });

  it('summarizeGlobalListTotals keeps transfer amounts in Trf and excludes them from net', () => {
    const t = summarizeGlobalListTotals([
      { type: 'income', amountMinor: 10_000 },
      { type: 'expense', amountMinor: -3_000 },
      { type: 'transfer', amountMinor: 50_000 },
      {
        type: 'expense',
        amountMinor: -4_000,
        categoryIsInvestment: true,
      },
    ]);
    expect(t.incomeMinor).toBe(10_000);
    expect(t.incomeCount).toBe(1);
    expect(t.expenseMinor).toBe(-3_000);
    expect(t.expenseCount).toBe(1);
    expect(t.investmentMinor).toBe(-4_000);
    expect(t.investmentCount).toBe(1);
    expect(t.transferMinor).toBe(50_000);
    expect(t.transferCount).toBe(1);
    expect(t.netMinor).toBe(3_000);
    expect(t.netCount).toBe(4);
  });

  it('summarizeGlobalListTotals empty is zeros', () => {
    expect(summarizeGlobalListTotals([])).toEqual(emptyLedgerPeriodTotals());
  });

  it('totalsByYearMonth groups months', () => {
    const map = totalsByYearMonth([
      { transactionDate: '2026-07-01', type: 'income', deltaMinor: 100 },
      { transactionDate: '2026-07-31', type: 'expense', deltaMinor: -40 },
      { transactionDate: '2026-06-15', type: 'expense', deltaMinor: -10 },
    ]);
    expect(map.get('2026-07')?.netMinor).toBe(60);
    expect(map.get('2026-07')?.netCount).toBe(2);
    expect(map.get('2026-06')?.expenseCount).toBe(1);
  });
});

describe('aggregateAccountPeriodStats', () => {
  const lines: AccountPeriodStatInput[] = [
    {
      accountId: 'a1',
      transactionDate: '2026-07-10',
      type: 'income',
      deltaMinor: 5_000,
    },
    {
      accountId: 'a1',
      transactionDate: '2026-07-15',
      type: 'expense',
      deltaMinor: -1_200,
    },
    {
      accountId: 'a1',
      transactionDate: '2026-06-20',
      type: 'transfer',
      deltaMinor: -500,
    },
    {
      accountId: 'a2',
      transactionDate: '2026-07-12',
      type: 'income',
      deltaMinor: 9_000,
    },
  ];

  it('filters by account and bounded window', () => {
    const t = aggregateAccountPeriodStats(lines, 'a1', {
      bounded: true,
      startIso: '2026-07-01',
      endIso: '2026-07-31',
    });
    expect(t.incomeMinor).toBe(5_000);
    expect(t.incomeCount).toBe(1);
    expect(t.expenseMinor).toBe(-1_200);
    expect(t.expenseCount).toBe(1);
    expect(t.transferCount).toBe(0);
    expect(t.netCount).toBe(2);
  });

  it('all_time includes every line for the account', () => {
    const t = aggregateAccountPeriodStats(lines, 'a1', { bounded: false });
    expect(t.transferMinor).toBe(-500);
    expect(t.netCount).toBe(3);
  });

  it('empty window → zeros', () => {
    const t = aggregateAccountPeriodStats(lines, 'a1', {
      bounded: true,
      startIso: '2025-01-01',
      endIso: '2025-01-31',
    });
    expect(t).toEqual(emptyLedgerPeriodTotals());
  });

  it('map helper covers listed accounts', () => {
    const map = aggregatePeriodStatsByAccount(
      lines,
      ['a1', 'a2', 'a3'],
      { bounded: true, startIso: '2026-07-01', endIso: '2026-07-31' },
    );
    expect(map.get('a1')?.netCount).toBe(2);
    expect(map.get('a2')?.incomeMinor).toBe(9_000);
    expect(map.get('a3')).toEqual(emptyLedgerPeriodTotals());
  });
});
