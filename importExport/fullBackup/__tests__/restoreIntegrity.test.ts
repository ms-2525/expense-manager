import {
  assertForeignKeyCheckResult,
  findBackupIntegrityProblem,
  sanitizeAutofillObservationRefs,
  RESTORE_MISSING_PROFILE_MESSAGE,
  RESTORE_ORPHAN_MESSAGE,
  RESTORE_UNSAFE_ATTACHMENT_MESSAGE,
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

  it('accepts older files that omit the budgets table', () => {
    const tables: BackupTableRows = {
      user_profile: [{ id: 'u1' }],
      categories: [{ id: 'cat-food' }],
    };
    expect(findBackupIntegrityProblem(tables)).toBeNull();
  });

  it('accepts a leftover parent plus subcategory slice', () => {
    const tables: BackupTableRows = {
      user_profile: [{ id: 'u1' }],
      categories: [{ id: 'cat-groc' }],
      subcategories: [{ id: 'sub-fruit', category_id: 'cat-groc' }],
      budgets: [
        {
          id: 'bud-groc',
          category_id: 'cat-groc',
          subcategory_id: null,
          parent_budget_id: null,
        },
        {
          id: 'bud-fruit',
          category_id: 'cat-groc',
          subcategory_id: 'sub-fruit',
          parent_budget_id: 'bud-groc',
        },
      ],
    };
    expect(findBackupIntegrityProblem(tables)).toBeNull();
  });

  it('refuses a budget whose category is not in the file', () => {
    const tables: BackupTableRows = {
      user_profile: [{ id: 'u1' }],
      categories: [{ id: 'cat-food' }],
      budgets: [{ id: 'bud-1', category_id: 'cat-missing' }],
    };
    expect(findBackupIntegrityProblem(tables)).toBe(RESTORE_ORPHAN_MESSAGE);
  });

  it('accepts older files that omit bill tracker tables', () => {
    const tables: BackupTableRows = {
      user_profile: [{ id: 'u1' }],
      accounts: [{ id: 'acc-cash' }],
    };
    expect(findBackupIntegrityProblem(tables)).toBeNull();
  });

  it('accepts a tracker with cycle, payment, note, and note file', () => {
    const tables: BackupTableRows = {
      user_profile: [{ id: 'u1' }],
      bill_trackers: [{ id: 'bt-1' }],
      bill_tracker_cycles: [{ id: 'cyc-1', tracker_id: 'bt-1' }],
      bill_tracker_payments: [{ id: 'pay-1', cycle_id: 'cyc-1' }],
      bill_tracker_notes: [{ id: 'note-1', tracker_id: 'bt-1' }],
      bill_tracker_note_attachments: [
        { id: 'att-1', bill_tracker_note_id: 'note-1' },
      ],
    };
    expect(findBackupIntegrityProblem(tables)).toBeNull();
  });

  it('refuses a cycle whose tracker is not in the file', () => {
    const tables: BackupTableRows = {
      user_profile: [{ id: 'u1' }],
      bill_trackers: [{ id: 'bt-1' }],
      bill_tracker_cycles: [{ id: 'cyc-1', tracker_id: 'bt-missing' }],
    };
    expect(findBackupIntegrityProblem(tables)).toBe(RESTORE_ORPHAN_MESSAGE);
  });

  it('refuses a fingerprint that points at a missing transaction', () => {
    const tables: BackupTableRows = {
      user_profile: [{ id: 'u1' }],
      accounts: [{ id: 'acc-cash' }],
      transactions: [{ id: 'txn-1', outflow_account_id: 'acc-cash' }],
      sms_fingerprint_state: [
        { id: 'fp-1', fingerprint: 'x', transaction_id: 'txn-missing' },
      ],
    };
    expect(findBackupIntegrityProblem(tables)).toBe(RESTORE_ORPHAN_MESSAGE);
  });

  it('accepts a fingerprint with a null transaction_id', () => {
    const tables: BackupTableRows = {
      user_profile: [{ id: 'u1' }],
      sms_fingerprint_state: [
        { id: 'fp-1', fingerprint: 'x', transaction_id: null },
      ],
    };
    expect(findBackupIntegrityProblem(tables)).toBeNull();
  });

  it('refuses an attachment id that could escape the attachments folder', () => {
    const tables: BackupTableRows = {
      user_profile: [{ id: 'u1' }],
      accounts: [{ id: 'acc-cash' }],
      transactions: [{ id: 'txn-1', outflow_account_id: 'acc-cash' }],
      transaction_attachments: [
        {
          id: '../secret',
          transaction_id: 'txn-1',
          storage_key: '../../evil',
        },
      ],
    };
    expect(findBackupIntegrityProblem(tables)).toBe(
      RESTORE_UNSAFE_ATTACHMENT_MESSAGE,
    );
  });

  it('refuses a leftover slice whose parent budget is not in the file', () => {
    const tables: BackupTableRows = {
      user_profile: [{ id: 'u1' }],
      categories: [{ id: 'cat-groc' }],
      budgets: [
        {
          id: 'bud-fruit',
          category_id: 'cat-groc',
          parent_budget_id: 'bud-missing',
        },
      ],
    };
    expect(findBackupIntegrityProblem(tables)).toBe(RESTORE_ORPHAN_MESSAGE);
  });
});

describe('assertForeignKeyCheckResult', () => {
  it('fails closed when PRAGMA throws, same as finding orphan rows', () => {
    expect(() =>
      assertForeignKeyCheckResult({ threw: true }),
    ).toThrow(RESTORE_ORPHAN_MESSAGE);
    expect(() =>
      assertForeignKeyCheckResult({ threw: false, rows: [{ table: 'x' }] }),
    ).toThrow(RESTORE_ORPHAN_MESSAGE);
  });

  it('does not throw when the check returns no rows', () => {
    expect(() =>
      assertForeignKeyCheckResult({ threw: false, rows: [] }),
    ).not.toThrow();
  });
});

describe('sanitizeAutofillObservationRefs', () => {
  it('nulls missing category/payee/txn refs and keeps valid ones', () => {
    const tables: BackupTableRows = {
      user_profile: [{ id: 'u1' }],
      categories: [{ id: 'cat-food' }],
      payees: [{ id: 'pay-1' }],
      transactions: [{ id: 'txn-1' }],
      sms_autofill_observations: [
        {
          id: 'obs-1',
          category_id: 'cat-missing',
          subcategory_id: 'sub-missing',
          payee_id: 'pay-1',
          transaction_id: 'txn-gone',
        },
        {
          id: 'obs-2',
          category_id: 'cat-food',
          payee_id: 'pay-missing',
          transaction_id: 'txn-1',
        },
      ],
    };
    sanitizeAutofillObservationRefs(tables);
    expect(tables.sms_autofill_observations![0]).toMatchObject({
      category_id: null,
      subcategory_id: null,
      payee_id: 'pay-1',
      transaction_id: null,
    });
    expect(tables.sms_autofill_observations![1]).toMatchObject({
      category_id: 'cat-food',
      payee_id: null,
      transaction_id: 'txn-1',
    });
  });
});
