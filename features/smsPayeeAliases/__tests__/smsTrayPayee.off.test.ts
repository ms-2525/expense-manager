jest.mock('../config', () => ({
  SMS_PAYEE_ALIASES_ENABLED: false,
  SMS_PAYEE_ALIAS_MIN_LENGTH: 3,
  SMS_PAYEE_ALIAS_MAX_LENGTH: 80,
}));

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { smsTrayPayeeName } = require('../domain/smsTrayPayee') as typeof import('../domain/smsTrayPayee');

describe('smsTrayPayeeName when aliases are off', () => {
  it('returns null even when a name is in the SMS', () => {
    expect(
      smsTrayPayeeName(
        'paid MAKEMYTRIP',
        'global',
        null,
        [
          {
            id: 'p1',
            name: 'MakeMyTrip',
            accountId: null,
            aliases: ['MAKEMYTRIP'],
          },
        ],
      ),
    ).toBeNull();
  });
});
