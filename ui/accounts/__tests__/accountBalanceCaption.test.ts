import { accountBalanceCaption } from '@/ui/accounts/accountBalanceCaption';

describe('accountBalanceCaption', () => {
  it('keeps Bal on + the last-txn date', () => {
    expect(accountBalanceCaption('Sat, 15 Aug 2026')).toEqual({
      prefix: 'Bal on',
      date: 'Sat, 15 Aug 2026',
    });
  });

  it('falls back to Bal when there is no date', () => {
    expect(accountBalanceCaption(null)).toEqual({
      prefix: 'Bal',
      date: null,
    });
  });
});
