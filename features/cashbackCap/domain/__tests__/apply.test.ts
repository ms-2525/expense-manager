import { applyCashbackCaps } from '../apply';
import {
  autoReversalMinor,
  effectiveReversalMinor,
  fifoWindowNetMinor,
  netCashbackMinor,
} from '../reversal';
import type { CashbackCapLine, CashbackCapRule } from '../types';

describe('cashback cap reversal', () => {
  it('auto reversal is excess over cap', () => {
    expect(autoReversalMinor(60_000, 50_000)).toBe(10_000);
    expect(autoReversalMinor(40_000, 50_000)).toBe(0);
  });

  it('net is raw minus reversal', () => {
    expect(netCashbackMinor(60_000, 10_000)).toBe(50_000);
  });

  it('override wins over auto', () => {
    expect(effectiveReversalMinor(60_000, 50_000, 12_000)).toBe(12_000);
    expect(effectiveReversalMinor(60_000, 50_000, null)).toBe(10_000);
  });

  it('FIFO window keeps leftover cap after earlier dates', () => {
    expect(fifoWindowNetMinor(40_000, 30_000, 50_000)).toBe(10_000);
    expect(fifoWindowNetMinor(0, 40_000, 50_000)).toBe(40_000);
    expect(fifoWindowNetMinor(50_000, 30_000, 50_000)).toBe(0);
  });
});

describe('applyCashbackCaps', () => {
  const rule: CashbackCapRule = {
    id: 'r1',
    userId: 'u1',
    accountId: 'card1',
    periodKind: 'calendar_month',
    capMinor: 50_000,
    percentBps: [500, 400],
    sortOrder: 0,
  };

  const lines: CashbackCapLine[] = [
    {
      accountId: 'card1',
      transactionDate: '2026-03-10',
      percentBp: 500,
      cashbackMinor: 40_000,
    },
    {
      accountId: 'card1',
      transactionDate: '2026-03-12',
      percentBp: 400,
      cashbackMinor: 20_000,
    },
    {
      accountId: 'card1',
      transactionDate: '2026-03-15',
      percentBp: 100,
      cashbackMinor: 5_000,
    },
  ];

  it('caps combined earn for grouped % and leaves other % uncapped', () => {
    const result = applyCashbackCaps({
      lines,
      rules: [rule],
      overrides: [],
      accountBillingDays: new Map([['card1', 15]]),
      fyStartMonth: 4,
      windowStartIso: '2026-03-01',
      windowEndIso: '2026-03-31',
    });
    expect(result.buckets[0]?.rawMinor).toBe(60_000);
    expect(result.buckets[0]?.reversalMinor).toBe(10_000);
    expect(result.buckets[0]?.netMinor).toBe(50_000);
    expect(result.uncappedMinor).toBe(5_000);
    expect(result.netTotalMinor).toBe(55_000);
  });

  it('uses full-period raw for a yearly cap even when the filter window is one month', () => {
    const yearRule: CashbackCapRule = {
      ...rule,
      periodKind: 'calendar_year',
      capMinor: 50_000,
      percentBps: [500],
    };
    const yearLines: CashbackCapLine[] = [
      {
        accountId: 'card1',
        transactionDate: '2026-01-10',
        percentBp: 500,
        cashbackMinor: 40_000,
      },
      {
        accountId: 'card1',
        transactionDate: '2026-12-10',
        percentBp: 500,
        cashbackMinor: 30_000,
      },
    ];
    const december = applyCashbackCaps({
      lines: yearLines,
      rules: [yearRule],
      overrides: [],
      accountBillingDays: new Map([['card1', 15]]),
      fyStartMonth: 4,
      windowStartIso: '2026-12-01',
      windowEndIso: '2026-12-31',
    });
    expect(december.buckets[0]?.rawMinor).toBe(70_000);
    expect(december.buckets[0]?.reversalMinor).toBe(20_000);
    expect(december.buckets[0]?.netMinor).toBe(50_000);
    // January already used 40k of the 50k cap — December keeps 10k.
    expect(december.netTotalMinor).toBe(10_000);

    const january = applyCashbackCaps({
      lines: yearLines,
      rules: [yearRule],
      overrides: [],
      accountBillingDays: new Map([['card1', 15]]),
      fyStartMonth: 4,
      windowStartIso: '2026-01-01',
      windowEndIso: '2026-01-31',
    });
    expect(january.netTotalMinor).toBe(40_000);
  });

  it('splits statement-month buckets across an August calendar window (FIFO)', () => {
    const statementRule: CashbackCapRule = {
      ...rule,
      periodKind: 'statement_month',
      capMinor: 50_000,
      percentBps: [500, 400],
    };
    const result = applyCashbackCaps({
      lines: [
        {
          accountId: 'card1',
          transactionDate: '2026-07-20',
          percentBp: 500,
          cashbackMinor: 57_130,
        },
        {
          accountId: 'card1',
          transactionDate: '2026-08-10',
          percentBp: 400,
          cashbackMinor: 21_835,
        },
        {
          accountId: 'card1',
          transactionDate: '2026-08-20',
          percentBp: 500,
          cashbackMinor: 5319,
        },
        {
          accountId: 'card1',
          transactionDate: '2026-08-05',
          percentBp: 150,
          cashbackMinor: 569,
        },
      ],
      rules: [statementRule],
      overrides: [],
      accountBillingDays: new Map([['card1', 15]]),
      fyStartMonth: 4,
      windowStartIso: '2026-08-01',
      windowEndIso: '2026-08-31',
    });

    const later = result.buckets.find(
      (b) => b.periodStartIso === '2026-08-16',
    );
    const earlier = result.buckets.find(
      (b) => b.periodStartIso === '2026-07-16',
    );
    expect(later).toMatchObject({
      rawMinor: 5319,
      reversalMinor: 0,
      netMinor: 5319,
    });
    expect(later?.slices.map((s) => s.kind)).toEqual(['window', 'after']);
    expect(earlier).toMatchObject({
      rawMinor: 78_965,
      reversalMinor: 28_965,
      netMinor: 50_000,
    });
    expect(earlier?.slices.map((s) => s.kind)).toEqual(['before', 'window']);
    expect(earlier?.slices[0]).toMatchObject({
      startIso: '2026-07-16',
      endIso: '2026-07-31',
      rawMinor: 57_130,
      netMinor: 50_000,
      reversalMinor: 7130,
    });
    expect(earlier?.slices[1]).toMatchObject({
      startIso: '2026-08-01',
      endIso: '2026-08-15',
      rawMinor: 21_835,
      netMinor: 0,
      reversalMinor: 21_835,
    });
    expect(result.uncappedMinor).toBe(569);
    expect(result.netTotalMinor).toBe(5319 + 569);
  });

  it('does not treat other-account cashback as uncapped when rules are scoped', () => {
    const result = applyCashbackCaps({
      lines: [
        ...lines,
        {
          accountId: 'other',
          transactionDate: '2026-03-10',
          percentBp: 500,
          cashbackMinor: 99_000,
        },
      ],
      rules: [rule],
      overrides: [],
      accountBillingDays: new Map([['card1', 15]]),
      fyStartMonth: 4,
      windowStartIso: '2026-03-01',
      windowEndIso: '2026-03-31',
    });
    expect(result.uncappedMinor).toBe(5_000 + 99_000);
    expect(result.netTotalMinor).toBe(55_000 + 99_000);
  });
});
