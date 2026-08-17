import {
  findBackupIntegrityProblem,
  RESTORE_MISSING_PROFILE_MESSAGE,
  RESTORE_ORPHAN_MESSAGE,
} from '../restoreIntegrity';
import type { BackupTableRows } from '../types';

describe('findBackupIntegrityProblem', () => {
  it('refuses a file with no user profile', () => {
    expect(findBackupIntegrityProblem({})).toBe(RESTORE_MISSING_PROFILE_MESSAGE);
    expect(findBackupIntegrityProblem({ user_profile: [] })).toBe(
      RESTORE_MISSING_PROFILE_MESSAGE,
    );
  });

  it('refuses a transaction whose account is not in the file', () => {
    const tables: BackupTableRows = {
      user_profile: [{ id: 'u1' }],
      accounts: [{ id: 'acc-cash' }],
      transactions: [
        {
          id: 'txn-1',
          outflow_account_id: 'acc-missing',
        },
      ],
    };
    expect(findBackupIntegrityProblem(tables)).toBe(RESTORE_ORPHAN_MESSAGE);
  });

  it('accepts a linked pair whose accounts exist in the file', () => {
    const tables: BackupTableRows = {
      user_profile: [{ id: 'u1' }],
      accounts: [{ id: 'acc-cash' }, { id: 'acc-bank' }],
      transactions: [
        {
          id: 'txn-parent',
          outflow_account_id: 'acc-cash',
        },
        {
          id: 'txn-child',
          outflow_account_id: 'acc-bank',
          linked_transaction_id: 'txn-parent',
        },
      ],
    };
    expect(findBackupIntegrityProblem(tables)).toBeNull();
  });

  it('ignores omitted optional refs (older files)', () => {
    const tables: BackupTableRows = {
      user_profile: [{ id: 'u1' }],
      accounts: [{ id: 'acc-cash' }],
      transactions: [{ id: 'txn-1', outflow_account_id: 'acc-cash' }],
    };
    expect(findBackupIntegrityProblem(tables)).toBeNull();
  });
});
