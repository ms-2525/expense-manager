import {
  cashflowListLineMinor,
  cashflowPeriodTotalsFromHomeLines,
  cashflowScopeToLedgerListScope,
  cashflowTransferNeutral,
} from '../cashflowScope';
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

describe('cashflowListLineMinor', () => {
  it('matches global list polarity', () => {
    expect(cashflowListLineMinor('expense', 10_000)).toBe(-10_000);
    expect(cashflowListLineMinor('expense', -5_000)).toBe(5_000);
    expect(cashflowListLineMinor('income', 5_000)).toBe(5_000);
    expect(cashflowListLineMinor('income', -2_000)).toBe(-2_000);
  });
});

describe('cashflowTransferNeutral', () => {
  it('is portfolio-only for transfers', () => {
    expect(cashflowTransferNeutral('portfolio', 'transfer')).toBe(true);
    expect(cashflowTransferNeutral('account', 'transfer')).toBe(false);
    expect(cashflowTransferNeutral('portfolio', 'expense')).toBe(false);
  });
});

describe('cashflowScopeToLedgerListScope', () => {
  it('maps portfolio ↔ global', () => {
    expect(cashflowScopeToLedgerListScope('portfolio')).toBe('global');
    expect(cashflowScopeToLedgerListScope('account')).toBe('account');
  });
});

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
