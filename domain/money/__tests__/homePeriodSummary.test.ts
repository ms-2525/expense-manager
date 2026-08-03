import {
  summarizeBalancePolarityAsOfPeriodEnd,
  summarizePeriodFlowInWindow,
} from '../homePeriodSummary';

const accounts = [
  { id: 'bank', openingBalanceMinor: 10000 },
  // Card debt opening in cash-flow polarity (same as bank signs).
  { id: 'card', openingBalanceMinor: -5000 },
];

const lines = [
  {
    accountId: 'bank',
    type: 'expense' as const,
    deltaMinor: -3000,
    transactionDate: '2026-07-15',
  },
  {
    accountId: 'bank',
    type: 'income' as const,
    deltaMinor: 2000,
    transactionDate: '2026-08-02',
  },
  {
    accountId: 'card',
    type: 'expense' as const,
    deltaMinor: -1000, // spend (same sign as bank expense)
    transactionDate: '2026-08-02',
  },
  {
    accountId: 'bank',
    type: 'transfer' as const,
    deltaMinor: -500,
    transactionDate: '2026-08-02',
  },
  {
    accountId: 'card',
    type: 'transfer' as const,
    deltaMinor: 500, // payment to card (inflow)
    transactionDate: '2026-08-02',
  },
];

describe('summarizePeriodFlowInWindow', () => {
  it('filters to the selected window (day vs all_time differ)', () => {
    const day = summarizePeriodFlowInWindow(lines, {
      bounded: true,
      startIso: '2026-08-02',
      endIso: '2026-08-02',
    });
    expect(day.incomeMinor).toBe(2000);
    expect(day.incomeCount).toBe(1);
    expect(day.expenseMinor).toBe(1000); // only card spend on that day
    expect(day.expenseCount).toBe(1);
    expect(day.transferMinor).toBe(500);
    expect(day.transferCount).toBe(1);

    const all = summarizePeriodFlowInWindow(lines, { bounded: false });
    expect(all.expenseMinor).toBe(4000); // bank 3000 + card 1000
    expect(all.expenseCount).toBe(2);
    expect(all.incomeMinor).toBe(2000);
  });

  it('excludes lines outside a past month window', () => {
    const july = summarizePeriodFlowInWindow(lines, {
      bounded: true,
      startIso: '2026-07-01',
      endIso: '2026-07-31',
    });
    expect(july.expenseMinor).toBe(3000);
    expect(july.incomeMinor).toBe(0);
    expect(july.transferCount).toBe(0);
  });
});

describe('summarizeBalancePolarityAsOfPeriodEnd', () => {
  it('as of before August omits August txs', () => {
    const asOfJuly = summarizeBalancePolarityAsOfPeriodEnd(
      accounts,
      lines,
      { bounded: true, startIso: '2026-07-01', endIso: '2026-07-31' },
    );
    // bank: 10000 - 3000 = 7000; card: -5000
    expect(asOfJuly.positiveMinor).toBe(7000);
    expect(asOfJuly.negativeMinor).toBe(-5000);
    expect(asOfJuly.netMinor).toBe(2000);
    expect(asOfJuly.positiveAccounts).toBe(1);
    expect(asOfJuly.negativeAccounts).toBe(1);
  });

  it('all_time includes every line', () => {
    const all = summarizeBalancePolarityAsOfPeriodEnd(accounts, lines, {
      bounded: false,
    });
    // bank: 10000 - 3000 + 2000 - 500 = 8500
    // card: -5000 - 1000 + 500 = -5500
    expect(all.positiveMinor).toBe(8500);
    expect(all.negativeMinor).toBe(-5500);
    expect(all.netMinor).toBe(3000);
  });
});
