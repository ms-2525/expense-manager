/**
 * Apply-to-existing include / exclude rule — pure mirror of the storage WHERE
 * (cashback_rate_set = 1 including 0%, primary account matches, transfers
 * skipped).
 */

import type { RewardApplyCandidate } from '../domain/applyPredicate';
import { cashbackTxnMatchesApply } from '../domain/applyPredicate';

function candidate(
  overrides: Partial<RewardApplyCandidate> = {},
): RewardApplyCandidate {
  return {
    type: 'expense',
    cashbackRateSet: true,
    outflowAccountId: 'card-1',
    inflowAccountId: null,
    ...overrides,
  };
}

describe('cashbackTxnMatchesApply', () => {
  it('includes any expense on the account with cashback_rate_set = 1 (0% included)', () => {
    expect(cashbackTxnMatchesApply(candidate(), 'card-1')).toBe(true);
  });

  it('includes an income whose inflow is the account', () => {
    expect(
      cashbackTxnMatchesApply(
        candidate({
          type: 'income',
          outflowAccountId: null,
          inflowAccountId: 'card-1',
        }),
        'card-1',
      ),
    ).toBe(true);
  });

  it('excludes a blank % row (cashback_rate_set = 0)', () => {
    expect(
      cashbackTxnMatchesApply(
        candidate({ cashbackRateSet: false }),
        'card-1',
      ),
    ).toBe(false);
  });

  it('excludes transfers even when the account is a leg', () => {
    expect(
      cashbackTxnMatchesApply(
        candidate({
          type: 'transfer',
          outflowAccountId: 'card-1',
          inflowAccountId: 'savings-1',
        }),
        'card-1',
      ),
    ).toBe(false);
  });

  it('excludes another account (expense uses outflow only, income inflow only)', () => {
    expect(
      cashbackTxnMatchesApply(
        candidate({
          type: 'expense',
          outflowAccountId: 'card-2',
          inflowAccountId: 'card-1',
        }),
        'card-1',
      ),
    ).toBe(false);
    expect(
      cashbackTxnMatchesApply(
        candidate({
          type: 'income',
          outflowAccountId: 'card-1',
          inflowAccountId: 'card-2',
        }),
        'card-1',
      ),
    ).toBe(false);
  });

  it('excludes a missing primary account', () => {
    expect(
      cashbackTxnMatchesApply(
        candidate({ outflowAccountId: null }),
        'card-1',
      ),
    ).toBe(false);
  });
});
