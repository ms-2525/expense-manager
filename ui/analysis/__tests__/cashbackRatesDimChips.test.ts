import {
  CASHBACK_RATES_DIM_CHIPS,
  isCashbackRatesDimension,
} from '../cashbackRatesDimension';

describe('cashback rates dimension chips', () => {
  it('uses action blue for Categories and Payees', () => {
    expect(CASHBACK_RATES_DIM_CHIPS).toEqual([
      { key: 'categories', label: 'Categories', tone: 'blue' },
      { key: 'payees', label: 'Payees', tone: 'blue' },
    ]);
  });

  it('accepts only categories | payees', () => {
    expect(isCashbackRatesDimension('categories')).toBe(true);
    expect(isCashbackRatesDimension('payees')).toBe(true);
    expect(isCashbackRatesDimension('modes')).toBe(false);
  });
});
