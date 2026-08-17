import {
  globalListAccountPresentation,
  ledgerAccountPillIsArchived,
} from '../globalListPresentation';

describe('globalListAccountPresentation', () => {
  const hdfc = { name: 'HDFC', icon: '🏦', type: 'Bank' };
  const cash = { name: 'Cash', icon: '💵', type: 'Cash' };
  const archivedHdfc = { ...hdfc, isArchived: true };

  it('labels expense from outflow account', () => {
    expect(
      globalListAccountPresentation('expense', 'a1', null, hdfc, null),
    ).toMatchObject({
      accountLabel: 'HDFC',
      primaryAccountId: 'a1',
      accountIcon: '🏦',
      outflowAccountName: 'HDFC',
      accountToIcon: null,
      accountArchived: false,
      accountToArchived: false,
    });
  });

  it('labels income from inflow account', () => {
    expect(
      globalListAccountPresentation('income', null, 'a2', null, cash),
    ).toMatchObject({
      accountLabel: 'Cash',
      primaryAccountId: 'a2',
      inflowAccountName: 'Cash',
      accountArchived: false,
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
      accountArchived: false,
      accountToArchived: false,
    });
  });

  it('marks archived from / to accounts for the grey pill', () => {
    expect(
      globalListAccountPresentation(
        'expense',
        'a1',
        null,
        archivedHdfc,
        null,
      ),
    ).toMatchObject({ accountArchived: true, accountToArchived: false });
    expect(
      globalListAccountPresentation(
        'transfer',
        'a1',
        'a2',
        archivedHdfc,
        cash,
      ),
    ).toMatchObject({ accountArchived: true, accountToArchived: false });
    expect(
      globalListAccountPresentation('income', null, 'a2', null, {
        ...cash,
        isArchived: true,
      }),
    ).toMatchObject({ accountArchived: true, accountToArchived: false });
  });
});

describe('ledgerAccountPillIsArchived', () => {
  it('greys the pill when either name is an archived account', () => {
    expect(ledgerAccountPillIsArchived(false, false)).toBe(false);
    expect(ledgerAccountPillIsArchived(true, false)).toBe(true);
    expect(ledgerAccountPillIsArchived(false, true)).toBe(true);
  });
});
