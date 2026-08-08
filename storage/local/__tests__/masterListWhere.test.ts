import { masterListWhere } from '../masterListWhere';

describe('masterListWhere', () => {
  it('defaults to global rows (account_id IS NULL)', () => {
    expect(masterListWhere()).toEqual({
      sql: 'user_id = ? AND account_id IS NULL',
      params: [],
    });
    expect(masterListWhere({})).toEqual({
      sql: 'user_id = ? AND account_id IS NULL',
      params: [],
    });
  });

  it('scopes to one account when accountId set', () => {
    expect(masterListWhere({ accountId: 'acct-1' })).toEqual({
      sql: 'user_id = ? AND account_id = ?',
      params: ['acct-1'],
    });
  });

  it('returns all accounts when allAccounts is true', () => {
    expect(masterListWhere({ allAccounts: true })).toEqual({
      sql: 'user_id = ?',
      params: [],
    });
    // allAccounts wins over accountId
    expect(
      masterListWhere({ allAccounts: true, accountId: 'acct-1' }),
    ).toEqual({
      sql: 'user_id = ?',
      params: [],
    });
  });

  it('treats empty accountId like global', () => {
    expect(masterListWhere({ accountId: '' })).toEqual({
      sql: 'user_id = ? AND account_id IS NULL',
      params: [],
    });
  });
});
