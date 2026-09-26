import { smsTrayPayeeName, type SmsTrayPayeeRow } from '../domain/smsTrayPayee';

const MAKE_MY_TRIP: SmsTrayPayeeRow = {
  id: 'p-mmt',
  name: 'MakeMyTrip',
  accountId: null,
  aliases: ['MAKEMYTRIP', 'MMT-PAY'],
};

const OTHER_ACCOUNT: SmsTrayPayeeRow = {
  id: 'p-other',
  name: 'Other Shop',
  accountId: 'acc-2',
  aliases: ['SHOP'],
};

const THIS_ACCOUNT: SmsTrayPayeeRow = {
  id: 'p-this',
  name: 'This Shop',
  accountId: 'acc-1',
  aliases: ['SHOP'],
};

describe('smsTrayPayeeName', () => {
  it('returns the payee when one alias hits', () => {
    expect(
      smsTrayPayeeName(
        'Debited Rs 1651.75 via UPI to MAKEMYTRIP',
        'global',
        null,
        [MAKE_MY_TRIP],
      ),
    ).toBe('MakeMyTrip');
  });

  it('returns null when nothing matches', () => {
    expect(
      smsTrayPayeeName('INR 100 debited', 'global', null, [MAKE_MY_TRIP]),
    ).toBeNull();
  });

  it('returns null when two payees hit so the form would show chips', () => {
    const second: SmsTrayPayeeRow = {
      id: 'p-2',
      name: 'Trip Also',
      accountId: null,
      aliases: ['MAKEMYTRIP'],
    };
    expect(
      smsTrayPayeeName('paid MAKEMYTRIP', 'global', null, [
        MAKE_MY_TRIP,
        second,
      ]),
    ).toBeNull();
  });

  it('uses only global payees when scope is global', () => {
    expect(
      smsTrayPayeeName('paid SHOP today', 'global', 'acc-1', [
        MAKE_MY_TRIP,
        THIS_ACCOUNT,
      ]),
    ).toBeNull();
  });

  it('uses the matched account payees when scope is account-wise', () => {
    expect(
      smsTrayPayeeName('paid SHOP today', 'account_wise', 'acc-1', [
        OTHER_ACCOUNT,
        THIS_ACCOUNT,
      ]),
    ).toBe('This Shop');
  });

  it('returns null for account-wise when the SMS matched no account', () => {
    expect(
      smsTrayPayeeName('paid SHOP today', 'account_wise', null, [
        THIS_ACCOUNT,
      ]),
    ).toBeNull();
  });

  it('does not treat a shorter word inside the alias as a hit', () => {
    expect(
      smsTrayPayeeName('paid MAKEMYTRIPS today', 'global', null, [
        MAKE_MY_TRIP,
      ]),
    ).toBeNull();
  });
});
