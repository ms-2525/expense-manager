/**
 * Off-switch gaps: the report builders take the pre-feature order when the UI
 * host passes its flag read as `rewardConversionSort: false` (the omitted
 * option path is asserted in `reportKeys.flagOff.test.ts` /
 * `domain/analysis` tests — not repeated here).
 *
 * Flag-off strings, resolve→100, and host resolution live in the
 * `*.flagOff.test.ts` siblings; the flip-back proof is the flag-on siblings
 * (`resolveValue.test.ts` / `format.test.ts`): the same stored 25 resolves to
 * 25 again, so no row is rewritten.
 */

jest.mock('../config', () => ({
  REWARD_CONVERSION_ENABLED: false,
}));

import {
  buildAnalysisWindow,
  type AnalysisLine,
} from '@/domain/analysis';
import { buildCashbackReport } from '@/domain/analysis/aggregation';
import { buildCashbackRatesReport } from '@/domain/analysis/cashbackRatesReport';

import { resolveRewardPointValuePaise } from '../domain/resolveValue';

function line(overrides: Partial<AnalysisLine> = {}): AnalysisLine {
  return {
    transactionId: 'tx1',
    transactionDate: '2026-03-10',
    type: 'expense',
    amountMinor: 10_000,
    accountId: 'card1',
    accountName: 'Card',
    accountIcon: null,
    accountType: 'Card',
    accountArchived: false,
    counterAccountId: null,
    counterAccountName: null,
    counterAccountIcon: null,
    counterAccountType: null,
    counterAccountArchived: false,
    categoryId: 'cat',
    categoryName: 'Cat',
    categoryIcon: null,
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
    cashbackPercentBp: 500,
    rewardPointValuePaise: 100,
    status: 'manual',
    hasAttachment: false,
    ...overrides,
  };
}

const ACCOUNTS = [{ id: 'card1', name: 'Card', icon: null }] as const;

describe('report builders with the host flag read false', () => {
  it('buildCashbackReport: explicit false equals omitted and keeps |₹| first', () => {
    const window = buildAnalysisWindow('month', 4, 1, 0);
    const day = window.periods[0]!.startIso;
    // Hosts resolve before the builder: the flag-off stored 25 arrives as 100.
    const lines = [
      line({
        transactionId: 'five-25',
        cashbackPercentBp: 500,
        amountMinor: 10_000,
        rewardPointValuePaise: resolveRewardPointValuePaise(25),
        transactionDate: day,
      }),
      line({
        transactionId: 'five-100',
        cashbackPercentBp: 500,
        amountMinor: 20_000,
        rewardPointValuePaise: resolveRewardPointValuePaise(100),
        transactionDate: day,
      }),
      line({
        transactionId: 'one-big',
        cashbackPercentBp: 100,
        amountMinor: 1_000_000,
        rewardPointValuePaise: resolveRewardPointValuePaise(100),
        transactionDate: day,
      }),
    ];

    const omitted = buildCashbackReport(lines, window);
    const explicitOff = buildCashbackReport(lines, window, {
      rewardConversionSort: false,
    });

    expect(explicitOff.byRate).toEqual(omitted.byRate);
    // ₹0.25 resolved to ₹1.00 merges with the other 5%; bigger |₹| 1% leads.
    expect(explicitOff.byRate.map((row) => row.percentBp)).toEqual([100, 500]);
    expect(explicitOff.byRate[1]).toMatchObject({
      rewardPointValuePaise: 100,
      txnCount: 2,
    });
  });

  it('buildCashbackRatesReport: flag-off hosts resolve first, so one 5% cell is 3 txns then 1%', () => {
    const window = buildAnalysisWindow('month', 4, 1, 0);
    const day = window.periods[0]!.startIso;
    // Hosts resolve before the builder (listAnalysisLines): stored 25/50 → 100.
    const lines = [
      line({
        transactionId: 'p25a',
        cashbackPercentBp: 500,
        rewardPointValuePaise: resolveRewardPointValuePaise(25),
        transactionDate: day,
      }),
      line({
        transactionId: 'p25b',
        cashbackPercentBp: 500,
        rewardPointValuePaise: resolveRewardPointValuePaise(25),
        transactionDate: day,
      }),
      line({
        transactionId: 'p50',
        cashbackPercentBp: 500,
        rewardPointValuePaise: resolveRewardPointValuePaise(50),
        transactionDate: day,
      }),
      line({
        transactionId: 'one',
        cashbackPercentBp: 100,
        rewardPointValuePaise: resolveRewardPointValuePaise(50),
        transactionDate: day,
      }),
    ];

    const rates = (options?: { rewardConversionSort?: boolean }) =>
      buildCashbackRatesReport(lines, window, ACCOUNTS, options).categoryRows[0]!
        .cells[0]!.rates;

    // Kill switch: one 5% line (count 3) then 1% — no pair split, no rewrite.
    expect(rates({ rewardConversionSort: false })).toEqual([
      { percentBp: 500, rewardPointValuePaise: 100, txnCount: 3 },
      { percentBp: 100, rewardPointValuePaise: 100, txnCount: 1 },
    ]);
    expect(rates()).toEqual(rates({ rewardConversionSort: false }));
  });
});
