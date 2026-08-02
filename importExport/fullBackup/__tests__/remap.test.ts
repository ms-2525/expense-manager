import {
  applyProfileExclusions,
  remapTablesToUserId,
  resolveBackupUserId,
} from '../remap';

describe('applyProfileExclusions', () => {
  it('nulls pin and sets freemium used from transaction count', () => {
    const out = applyProfileExclusions(
      {
        id: 'u1',
        pin_hash: 'abc',
        lifetime_creates_used: 0,
        currency_code: 'INR',
      },
      42,
    );
    expect(out.pin_hash).toBeNull();
    expect(out.lifetime_creates_used).toBe(42);
    expect(out.currency_code).toBe('INR');
  });
});

describe('remapTablesToUserId', () => {
  it('rewrites profile id and user_id columns onto device user', () => {
    const remapped = remapTablesToUserId(
      {
        user_profile: [{ id: 'backup-user', currency_code: 'INR' }],
        accounts: [{ id: 'a1', user_id: 'backup-user', name: 'Cash' }],
        transactions: [{ id: 't1', user_id: 'backup-user', type: 'expense' }],
      },
      'device-user',
      'backup-user',
    );
    expect(remapped.user_profile?.[0]?.id).toBe('device-user');
    expect(remapped.accounts?.[0]?.user_id).toBe('device-user');
    expect(remapped.transactions?.[0]?.user_id).toBe('device-user');
  });
});

describe('resolveBackupUserId', () => {
  it('reads id from first user_profile row', () => {
    expect(
      resolveBackupUserId({ user_profile: [{ id: 'u-from-backup' }] }),
    ).toBe('u-from-backup');
    expect(resolveBackupUserId({})).toBeNull();
  });
});
