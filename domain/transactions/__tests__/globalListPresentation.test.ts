import { globalListAccountPresentation } from '../globalListPresentation';

describe('globalListAccountPresentation', () => {
  const hdfc = { name: 'HDFC', icon: '🏦', type: 'Bank' };
  const cash = { name: 'Cash', icon: '💵', type: 'Cash' };

  it('labels expense from outflow account', () => {
    expect(
      globalListAccountPresentation('expense', 'a1', null, hdfc, null),
    ).toMatchObject({
      accountLabel: 'HDFC',
      primaryAccountId: 'a1',
      accountIcon: '🏦',
      outflowAccountName: 'HDFC',
      accountToIcon: null,
    });
  });

  it('labels income from inflow account', () => {
    expect(
      globalListAccountPresentation('income', null, 'a2', null, cash),
    ).toMatchObject({
      accountLabel: 'Cash',
      primaryAccountId: 'a2',
      inflowAccountName: 'Cash',
    });
  });

  it('labels transfer as From → To path', () => {
    expect(
      globalListAccountPresentation('transfer', 'a1', 'a2', hdfc, cash),
    ).toMatchObject({
      accountLabel: 'HDFC → Cash',
      primaryAccountId: 'a1',
      accountIcon: '🏦',
      accountToIcon: '💵',
      outflowAccountName: 'HDFC',
      inflowAccountName: 'Cash',
    });
  });
});
