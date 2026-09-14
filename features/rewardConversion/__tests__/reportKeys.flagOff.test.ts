/**
 * Flag off: stored point values resolve neutral, so report labels vanish and
 * pairs merge exactly like the pre-feature app.
 */

jest.mock('../config', () => ({
  REWARD_CONVERSION_ENABLED: false,
}));

import {
  buildAnalysisWindow,
  type AnalysisLine,
} from '@/domain/analysis';
import { buildCashbackReport } from '@/domain/analysis/aggregation';

import {
  cashbackByRateSubtitle,
  cashbackRatesCellSublabel,
  sameCashbackRatePair,
} from '../domain/reportKeys';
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

describe('report labels with the flag off', () => {
  it('a stored 25 shows no stacked line and equals neutral 100', () => {
    expect(cashbackByRateSubtitle(500, 25)).toBeNull();
    expect(cashbackRatesCellSublabel(500, 25)).toBeNull();
    expect(
      sameCashbackRatePair(
        { percentBp: 500, rewardPointValuePaise: 25 },
        { percentBp: 500, rewardPointValuePaise: 100 },
      ),
    ).toBe(true);
  });

  it('resolved lines merge one 5% row and keep the |₹|-first order', () => {
    const window = buildAnalysisWindow('month', 4, 1, 0);
    const day = window.periods[0]!.startIso;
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
        rewardPointValuePaise: 100,
        transactionDate: day,
      }),
    ];
    const report = buildCashbackReport(lines, window);
    // ₹0.25 and ₹1.00 merge; bigger |₹| 1% leads (pre-feature order).
    expect(report.byRate).toEqual([
      {
        percentBp: 100,
        rewardPointValuePaise: 100,
        cashbackMinor: 10_000,
        txnCount: 1,
      },
      {
        percentBp: 500,
        rewardPointValuePaise: 100,
        cashbackMinor: 1500,
        txnCount: 2,
      },
    ]);
  });
});
