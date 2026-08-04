import { accountLedgerHeaderActionFlags } from '@/ui/accounts/accountLedgerHeaderActions';

describe('accountLedgerHeaderActionFlags', () => {
  it('hides Add and SMS when add is not allowed (read-only statement)', () => {
    expect(
      accountLedgerHeaderActionFlags({ allowAddTransaction: false }),
    ).toEqual({
      showAdd: false,
      showSms: false,
      showSearch: true,
    });
  });

  it('shows Add, SMS, and search when add is allowed', () => {
    expect(
      accountLedgerHeaderActionFlags({ allowAddTransaction: true }),
    ).toEqual({
      showAdd: true,
      showSms: true,
      showSearch: true,
    });
  });
});
