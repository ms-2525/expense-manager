import { cashbackCapRateOptionsForAccount } from '../rateOptions';

describe('cashbackCapRateOptionsForAccount', () => {
  const rates = [
    { id: 'g1', accountId: null, percentBp: 100 },
    { id: 'g2', accountId: null, percentBp: 200 },
    { id: 'a1', accountId: 'card-a', percentBp: 300 },
    { id: 'a2', accountId: 'card-a', percentBp: 500 },
    { id: 'b1', accountId: 'card-b', percentBp: 400 },
  ];

  it('global scope shows only null-account master rows', () => {
    expect(
      cashbackCapRateOptionsForAccount(rates, 'global', 'card-a').map(
        (r) => r.percentBp,
      ),
    ).toEqual([100, 200]);
  });

  it('account-wise scope shows only rates for the picked card', () => {
    expect(
      cashbackCapRateOptionsForAccount(rates, 'account_wise', 'card-a').map(
        (r) => r.percentBp,
      ),
    ).toEqual([300, 500]);
    expect(
      cashbackCapRateOptionsForAccount(rates, 'account_wise', 'card-b').map(
        (r) => r.percentBp,
      ),
    ).toEqual([400]);
  });

  it('account-wise with blank account returns none', () => {
    expect(
      cashbackCapRateOptionsForAccount(rates, 'account_wise', ''),
    ).toEqual([]);
  });
});
