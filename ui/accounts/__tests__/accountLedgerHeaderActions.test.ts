import { accountLedgerHeaderActionFlags } from '@/ui/accounts/accountLedgerHeaderActions';

describe('accountLedgerHeaderActionFlags', () => {
  it('hides Add and SMS when add is not allowed (read-only statement)', () => {
    expect(
      accountLedgerHeaderActionFlags({ allowAddTransaction: false }),
    ).toEqual({
      showAdd: false,
      showSms: false,
      showSearch: true,
      showCashbackRates: false,
    });
  });

  it('shows Add, SMS, and search when add is allowed', () => {
    expect(
      accountLedgerHeaderActionFlags({ allowAddTransaction: true }),
    ).toEqual({
      showAdd: true,
      showSms: true,
      showSearch: true,
      showCashbackRates: false,
    });
  });

  it('CC statement swaps Search for Cashback rates', () => {
    expect(
      accountLedgerHeaderActionFlags({
        allowAddTransaction: false,
        cashbackRatesInsteadOfSearch: true,
      }),
    ).toEqual({
      showAdd: false,
      showSms: false,
      showSearch: false,
      showCashbackRates: true,
    });
  });
});
