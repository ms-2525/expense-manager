import { cashflowPeriodTotalsFromHomeLines } from '../cashflowScope';
import {
  emptyHomePeriodFlowTotals,
  type HomePeriodStatLine,
} from '../homePeriodTypes';
import { aggregateAccountPeriodStats } from '../ledgerPeriodStats';

const window = {
  bounded: true,
  startIso: '2026-08-02',
  endIso: '2026-08-02',
} as const;

const lines: HomePeriodStatLine[] = [
  {
    accountId: 'bank',
    type: 'income',
    deltaMinor: 2000,
    transactionDate: '2026-08-02',
  },
  {
    accountId: 'card',
    type: 'expense',
    deltaMinor: -1000,
    transactionDate: '2026-08-02',
  },
  {
    accountId: 'bank',
    type: 'transfer',
    deltaMinor: -500,
    transactionDate: '2026-08-02',
  },
  {
    accountId: 'card',
    type: 'transfer',
    deltaMinor: 500,
    transactionDate: '2026-08-02',
  },
];

describe('cashflowPeriodTotalsFromHomeLines', () => {
  it('portfolio: signed I/E, transfer net 0, one transfer count', () => {
    const t = cashflowPeriodTotalsFromHomeLines('portfolio', lines, window);
    expect(t.incomeMinor).toBe(2000);
    expect(t.expenseMinor).toBe(-1000);
    expect(t.transferMinor).toBe(0);
    expect(t.transferVolumeMinor).toBe(500);
    expect(t.transferCount).toBe(1);
  });

  it('portfolio: transfer volume sums outbound legs (unsigned)', () => {
    const xferLines: HomePeriodStatLine[] = [
      {
        accountId: 'bank',
        type: 'transfer',
        deltaMinor: -1000,
        transactionDate: '2026-08-02',
      },
      {
        accountId: 'savings',
        type: 'transfer',
        deltaMinor: 1000,
        transactionDate: '2026-08-02',
      },
      {
        accountId: 'bank',
        type: 'transfer',
        deltaMinor: -2000,
        transactionDate: '2026-08-02',
      },
      {
        accountId: 'wallet',
        type: 'transfer',
        deltaMinor: 2000,
        transactionDate: '2026-08-02',
      },
    ];
    const t = cashflowPeriodTotalsFromHomeLines('portfolio', xferLines, window);
    expect(t.transferMinor).toBe(0);
    expect(t.transferVolumeMinor).toBe(3000);
    expect(t.transferCount).toBe(2);
  });

  it('account without accountId returns empty totals', () => {
    expect(cashflowPeriodTotalsFromHomeLines('account', lines, window)).toEqual(
      emptyHomePeriodFlowTotals(),
    );
  });

  it('account: matches ledger period stats for that account', () => {
    const fromSeam = cashflowPeriodTotalsFromHomeLines(
      'account',
      lines,
      window,
      'bank',
    );
    const fromLedger = aggregateAccountPeriodStats(lines, 'bank', window);
    expect(fromSeam.incomeMinor).toBe(fromLedger.incomeMinor);
    expect(fromSeam.expenseMinor).toBe(fromLedger.expenseMinor);
    expect(fromSeam.transferMinor).toBe(fromLedger.transferMinor);
    expect(fromSeam.transferCount).toBe(fromLedger.transferCount);
    expect(fromSeam.transferMinor).toBe(-500);
  });

  it('portfolio: one inbound live leg still counts volume and 1 transfer', () => {
    const inbound: HomePeriodStatLine[] = [
      {
        accountId: 'bank',
        type: 'transfer',
        deltaMinor: 500,
        transactionDate: '2026-08-02',
        transactionId: 'xfer-in',
      },
    ];
    const t = cashflowPeriodTotalsFromHomeLines('portfolio', inbound, window);
    expect(t.transferVolumeMinor).toBe(500);
    expect(t.transferCount).toBe(1);
  });

  it('portfolio: one outbound live leg still counts volume and 1 transfer', () => {
    const outbound: HomePeriodStatLine[] = [
      {
        accountId: 'bank',
        type: 'transfer',
        deltaMinor: -500,
        transactionDate: '2026-08-02',
        transactionId: 'xfer-out',
      },
    ];
    const t = cashflowPeriodTotalsFromHomeLines('portfolio', outbound, window);
    expect(t.transferVolumeMinor).toBe(500);
    expect(t.transferCount).toBe(1);
  });

  it('portfolio: two-leg transfer with shared id is volume = amount, count = 1', () => {
    const twoLeg: HomePeriodStatLine[] = [
      {
        accountId: 'bank',
        type: 'transfer',
        deltaMinor: -500,
        transactionDate: '2026-08-02',
        transactionId: 'xfer-ab',
      },
      {
        accountId: 'card',
        type: 'transfer',
        deltaMinor: 500,
        transactionDate: '2026-08-02',
        transactionId: 'xfer-ab',
      },
    ];
    const t = cashflowPeriodTotalsFromHomeLines('portfolio', twoLeg, window);
    expect(t.transferVolumeMinor).toBe(500);
    expect(t.transferCount).toBe(1);
  });

  it('account parity: card transfer in is positive', () => {
    const t = cashflowPeriodTotalsFromHomeLines(
      'account',
      lines,
      window,
      'card',
    );
    expect(t.expenseMinor).toBe(-1000);
    expect(t.transferMinor).toBe(500);
  });
});

/**
 * F10 product (2026-08-29): account Home Trf volume is abs(signed net of
 * this account’s transfer legs), not outbound-leg sum. Portfolio stays
 * unique-txn outbound + unmatched inbound. Do not “fix” account volume to
 * match portfolio.
 */
describe('account-scope transfer volume (F10 product)', () => {
  const twoWay: HomePeriodStatLine[] = [
    {
      accountId: 'bank',
      type: 'transfer',
      deltaMinor: -2000,
      transactionDate: '2026-08-02',
      transactionId: 'out-to-savings',
    },
    {
      accountId: 'savings',
      type: 'transfer',
      deltaMinor: 2000,
      transactionDate: '2026-08-02',
      transactionId: 'out-to-savings',
    },
    {
      accountId: 'bank',
      type: 'transfer',
      deltaMinor: 500,
      transactionDate: '2026-08-02',
      transactionId: 'in-from-wallet',
    },
    {
      accountId: 'wallet',
      type: 'transfer',
      deltaMinor: -500,
      transactionDate: '2026-08-02',
      transactionId: 'in-from-wallet',
    },
  ];

  it('one account with out-leg and in-leg: volume is abs(net), not outbound sum', () => {
    const bank = cashflowPeriodTotalsFromHomeLines(
      'account',
      twoWay,
      window,
      'bank',
    );
    const fromLedger = aggregateAccountPeriodStats(twoWay, 'bank', window);

    expect(fromLedger.transferMinor).toBe(-1500);
    expect(fromLedger.transferCount).toBe(2);
    expect(bank.transferMinor).toBe(-1500);
    expect(bank.transferCount).toBe(2);
    expect(bank.transferVolumeMinor).toBe(1500);
    expect(bank.transferVolumeMinor).not.toBe(2000);
  });

  it('equal in and out on the same account: volume is 0', () => {
    const equal: HomePeriodStatLine[] = [
      {
        accountId: 'bank',
        type: 'transfer',
        deltaMinor: -1000,
        transactionDate: '2026-08-02',
        transactionId: 'a-to-b',
      },
      {
        accountId: 'bank',
        type: 'transfer',
        deltaMinor: 1000,
        transactionDate: '2026-08-02',
        transactionId: 'c-to-a',
      },
    ];
    const bank = cashflowPeriodTotalsFromHomeLines(
      'account',
      equal,
      window,
      'bank',
    );
    expect(bank.transferMinor).toBe(0);
    expect(bank.transferCount).toBe(2);
    expect(bank.transferVolumeMinor).toBe(0);
  });

  it('portfolio on the same fixture still sums unique-txn volume (not abs net)', () => {
    const portfolio = cashflowPeriodTotalsFromHomeLines(
      'portfolio',
      twoWay,
      window,
    );
    expect(portfolio.transferMinor).toBe(0);
    expect(portfolio.transferVolumeMinor).toBe(2500);
    expect(portfolio.transferCount).toBe(2);
  });
});
