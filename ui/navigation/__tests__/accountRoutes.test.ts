import {
  accountCardsHref,
  accountEditHref,
} from '@/ui/navigation/accountRoutes';

describe('accountRoutes', () => {
  it('builds Cards detail href for an account', () => {
    expect(accountCardsHref('acc-1')).toBe('/cards/acc-1');
  });

  it('builds account edit href for cycle/grace setup', () => {
    expect(accountEditHref('acc-1')).toBe('/accounts/acc-1/edit');
  });
});
