import {
  homePeriodFlowToLedgerTotals,
  summarizeAccountPeriodFlowInWindow,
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
    expect(day.expenseMinor).toBe(-1000);
    expect(day.expenseCount).toBe(1);
    expect(day.transferMinor).toBe(0);
    expect(day.transferCount).toBe(1);

    const all = summarizePeriodFlowInWindow(lines, { bounded: false });
    expect(all.expenseMinor).toBe(-4000); // bank −3000 + card −1000
    expect(all.expenseCount).toBe(2);
    expect(all.incomeMinor).toBe(2000);
  });

  it('excludes lines outside a past month window', () => {
    const july = summarizePeriodFlowInWindow(lines, {
      bounded: true,
      startIso: '2026-07-01',
      endIso: '2026-07-31',
    });
    expect(july.expenseMinor).toBe(-3000);
    expect(july.incomeMinor).toBe(0);
    expect(july.transferCount).toBe(0);
  });

  it('splits investment expense out of lifestyle expense (E1)', () => {
    const mixed = [
      {
        accountId: 'bank',
        type: 'expense' as const,
        deltaMinor: -3000,
        transactionDate: '2026-08-02',
        categoryIsInvestment: false,
      },
      {
        accountId: 'bank',
        type: 'expense' as const,
        deltaMinor: -2000,
        transactionDate: '2026-08-02',
        categoryIsInvestment: true,
      },
    ];
    const t = summarizePeriodFlowInWindow(mixed, { bounded: false });
    expect(t.expenseMinor).toBe(-3000);
    expect(t.investmentMinor).toBe(-2000);
    expect(t.expenseMinor + t.investmentMinor).toBe(-5000);
  });

  it('R1: refund on investment category reduces investment only', () => {
    const refunds = [
      {
        accountId: 'bank',
        type: 'expense' as const,
        // spend form +5000 → cash-flow delta −5000
        deltaMinor: -5000,
        transactionDate: '2026-08-02',
        categoryIsInvestment: true,
      },
      {
        accountId: 'bank',
        type: 'expense' as const,
        // refund form −1500 → cash-flow delta +1500
        deltaMinor: 1500,
        transactionDate: '2026-08-02',
        categoryIsInvestment: true,
      },
    ];
    const t = summarizePeriodFlowInWindow(refunds, { bounded: false });
    expect(t.investmentMinor).toBe(-3500);
    expect(t.expenseMinor).toBe(0);
    expect(t.incomeMinor).toBe(0);
  });
});

describe('summarizeAccountPeriodFlowInWindow', () => {
  it('scopes to one account without transfer undouble', () => {
    const t = summarizeAccountPeriodFlowInWindow(lines, 'bank', {
      bounded: true,
      startIso: '2026-08-02',
      endIso: '2026-08-02',
    });
    expect(t.incomeMinor).toBe(2000);
    expect(t.expenseMinor).toBe(0);
    // One transfer leg only (no ÷2)
    expect(t.transferMinor).toBe(-500);
    expect(t.transferCount).toBe(1);
  });

  it('splits investment on that account (E1)', () => {
    const mixed = [
      {
        accountId: 'bank',
        type: 'expense' as const,
        deltaMinor: -1000,
        transactionDate: '2026-08-02',
        categoryIsInvestment: false,
      },
      {
        accountId: 'bank',
        type: 'expense' as const,
        deltaMinor: -4000,
        transactionDate: '2026-08-02',
        categoryIsInvestment: true,
      },
      {
        accountId: 'card',
        type: 'expense' as const,
        deltaMinor: -900,
        transactionDate: '2026-08-02',
        categoryIsInvestment: true,
      },
    ];
    const bank = summarizeAccountPeriodFlowInWindow(mixed, 'bank', {
      bounded: false,
    });
    expect(bank.expenseMinor).toBe(-1000);
    expect(bank.investmentMinor).toBe(-4000);
    expect(bank.expenseMinor + bank.investmentMinor).toBe(-5000);

    const card = summarizeAccountPeriodFlowInWindow(mixed, 'card', {
      bounded: false,
    });
    expect(card.investmentMinor).toBe(-900);
    expect(card.expenseMinor).toBe(0);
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

  it('skips a book whose opening as-of is after the window end', () => {
    const futureBook = [
      {
        id: 'new-bank',
        openingBalanceMinor: 50_000,
        openingAsOfDate: '2026-08-01',
      },
    ];
    const july = summarizeBalancePolarityAsOfPeriodEnd(
      futureBook,
      [],
      { bounded: true, startIso: '2026-07-01', endIso: '2026-07-31' },
    );
    expect(july.netMinor).toBe(0);
    expect(july.totalAccounts).toBe(0);

    const august = summarizeBalancePolarityAsOfPeriodEnd(
      futureBook,
      [],
      { bounded: true, startIso: '2026-08-01', endIso: '2026-08-31' },
    );
    expect(august.netMinor).toBe(50_000);
    expect(august.totalAccounts).toBe(1);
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

  it('as-of July still includes June history; July flow does not', () => {
    const withJune = [
      {
        accountId: 'bank',
        type: 'income' as const,
        deltaMinor: 4000,
        transactionDate: '2026-06-15',
      },
      ...lines,
    ];
    const julyWindow = {
      bounded: true as const,
      startIso: '2026-07-01',
      endIso: '2026-07-31',
    };
    const asOf = summarizeBalancePolarityAsOfPeriodEnd(
      accounts,
      withJune,
      julyWindow,
    );
    // bank: 10000 + 4000 (June) - 3000 (July) = 11000; card: -5000
    expect(asOf.positiveMinor).toBe(11000);
    expect(asOf.negativeMinor).toBe(-5000);
    expect(asOf.netMinor).toBe(6000);

    const flow = summarizePeriodFlowInWindow(withJune, julyWindow);
    expect(flow.incomeMinor).toBe(0);
    expect(flow.expenseMinor).toBe(-3000);
  });

  it('flow includes start and end days and excludes the day after', () => {
    const edge = [
      {
        accountId: 'bank',
        type: 'expense' as const,
        deltaMinor: -100,
        transactionDate: '2026-07-01',
      },
      {
        accountId: 'bank',
        type: 'expense' as const,
        deltaMinor: -200,
        transactionDate: '2026-07-31',
      },
      {
        accountId: 'bank',
        type: 'expense' as const,
        deltaMinor: -400,
        transactionDate: '2026-08-01',
      },
      {
        accountId: 'bank',
        type: 'expense' as const,
        deltaMinor: -800,
        transactionDate: '2026-06-30',
      },
    ];
    const july = summarizePeriodFlowInWindow(edge, {
      bounded: true,
      startIso: '2026-07-01',
      endIso: '2026-07-31',
    });
    expect(july.expenseMinor).toBe(-300);
    expect(july.expenseCount).toBe(2);
  });
});

describe('homePeriodFlowToLedgerTotals', () => {
  it('maps flow fields and derives net from signed legs', () => {
    const ledger = homePeriodFlowToLedgerTotals({
      expenseMinor: -3000,
      expenseCount: 2,
      investmentMinor: -1000,
      investmentCount: 1,
      incomeMinor: 5000,
      incomeCount: 1,
      transferMinor: 0,
      transferCount: 3,
      transferVolumeMinor: 7500,
    });
    expect(ledger.expenseMinor).toBe(-3000);
    expect(ledger.investmentMinor).toBe(-1000);
    expect(ledger.incomeMinor).toBe(5000);
    expect(ledger.transferMinor).toBe(7500);
    expect(ledger.netMinor).toBe(1000);
    expect(ledger.netCount).toBe(7);
  });
});
