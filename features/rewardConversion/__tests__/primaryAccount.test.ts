import { primaryAccountIdForRewardStamp } from '../domain/primaryAccount';

describe('primaryAccountIdForRewardStamp', () => {
  it('expense uses the outflow account', () => {
    expect(
      primaryAccountIdForRewardStamp({
        type: 'expense',
        outflowAccountId: 'card-1',
        inflowAccountId: null,
      }),
    ).toBe('card-1');
  });

  it('income uses the inflow account', () => {
    expect(
      primaryAccountIdForRewardStamp({
        type: 'income',
        outflowAccountId: null,
        inflowAccountId: 'bank-1',
      }),
    ).toBe('bank-1');
  });

  it('transfer has no primary account (never stamped)', () => {
    expect(
      primaryAccountIdForRewardStamp({
        type: 'transfer',
        outflowAccountId: 'bank-1',
        inflowAccountId: 'card-1',
      }),
    ).toBeNull();
  });

  it('missing leg stays null', () => {
    expect(
      primaryAccountIdForRewardStamp({
        type: 'expense',
        outflowAccountId: null,
        inflowAccountId: null,
      }),
    ).toBeNull();
  });
});
