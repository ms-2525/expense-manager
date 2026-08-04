import { accountLedgerHeaderActionFlags } from '@/ui/accounts/accountLedgerHeaderActions';

describe('accountLedgerHeaderActionFlags', () => {
  it('hides Add and SMS when add is not allowed (read-only statement)', () => {
    expect(
      accountLedgerHeaderActionFlags({ allowAddTransaction: false }),
    ).toEqual({
      showAdd: false,
      showSms: false,
      showSearch: true,
      showCards: false,
    });
  });

  it('shows Add, SMS, and search when add is allowed', () => {
    expect(
      accountLedgerHeaderActionFlags({ allowAddTransaction: true }),
    ).toEqual({
      showAdd: true,
      showSms: true,
      showSearch: true,
      showCards: false,
    });
  });

  it('shows Cards for credit-card accounts', () => {
    expect(
      accountLedgerHeaderActionFlags({
        allowAddTransaction: true,
        isCreditCard: true,
      }),
    ).toEqual({
      showAdd: true,
      showSms: true,
      showSearch: true,
      showCards: true,
    });
  });

  it('hides Cards on read-only CC statement (create affordances off)', () => {
    expect(
      accountLedgerHeaderActionFlags({
        allowAddTransaction: false,
        isCreditCard: true,
      }),
    ).toEqual({
      showAdd: false,
      showSms: false,
      showSearch: true,
      showCards: false,
    });
  });
});
