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
        budgets: [
          {
            id: 'bud-groc',
            user_id: 'backup-user',
            category_id: 'cat-1',
            parent_budget_id: null,
          },
          {
            id: 'bud-fruit',
            user_id: 'backup-user',
            category_id: 'cat-1',
            parent_budget_id: 'bud-groc',
          },
        ],
      },
      'device-user',
      'backup-user',
    );
    expect(remapped.user_profile?.[0]?.id).toBe('device-user');
    expect(remapped.accounts?.[0]?.user_id).toBe('device-user');
    expect(remapped.transactions?.[0]?.user_id).toBe('device-user');
    expect(remapped.budgets?.[0]?.user_id).toBe('device-user');
    expect(remapped.budgets?.[1]?.user_id).toBe('device-user');
    expect(remapped.budgets?.[1]?.parent_budget_id).toBe('bud-groc');
    expect(remapped.budgets?.[0]?.category_id).toBe('cat-1');
  });

  it('keeps attachment ids so a zip rematch after reinstall still works', () => {
    const remapped = remapTablesToUserId(
      {
        user_profile: [{ id: 'backup-user' }],
        transaction_attachments: [
          { id: 'att-1', user_id: 'backup-user', transaction_id: 't1' },
        ],
        account_note_attachments: [
          { id: 'note-att-1', user_id: 'backup-user', account_note_id: 'n1' },
        ],
        bill_tracker_note_attachments: [
          {
            id: 'bt-att-1',
            user_id: 'backup-user',
            bill_tracker_note_id: 'btn-1',
          },
        ],
      },
      'device-user',
      'backup-user',
    );
    expect(remapped.transaction_attachments?.[0]?.user_id).toBe('device-user');
    expect(remapped.transaction_attachments?.[0]?.id).toBe('att-1');
    expect(remapped.account_note_attachments?.[0]?.user_id).toBe('device-user');
    expect(remapped.account_note_attachments?.[0]?.id).toBe('note-att-1');
    expect(remapped.bill_tracker_note_attachments?.[0]?.user_id).toBe(
      'device-user',
    );
    expect(remapped.bill_tracker_note_attachments?.[0]?.id).toBe('bt-att-1');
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
