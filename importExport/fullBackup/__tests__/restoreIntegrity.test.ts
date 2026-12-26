import {
  assertForeignKeyCheckResult,
  findBackupIntegrityProblem,
  RESTORE_ACCOUNT_TYPE_MESSAGE,
  RESTORE_DUPLICATE_ATTACHMENT_MESSAGE,
  RESTORE_FOREIGN_USER_MESSAGE,
  RESTORE_MISSING_PROFILE_MESSAGE,
  RESTORE_ORPHAN_MESSAGE,
  RESTORE_UNSAFE_ATTACHMENT_MESSAGE,
} from '../restoreIntegrity';
import type { BackupTableRows } from '../types';

const u = { user_id: 'u1' };

function profileTables(
  extra: BackupTableRows = {},
): BackupTableRows {
  return { user_profile: [{ id: 'u1' }], ...extra };
}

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
      accounts: [{ id: 'acc-cash', ...u }],
      transactions: [
        {
          id: 'txn-1',
          ...u,
          outflow_account_id: 'acc-missing',
        },
      ],
    };
    expect(findBackupIntegrityProblem(tables)).toBe(RESTORE_ORPHAN_MESSAGE);
  });

  it('accepts a linked pair whose accounts exist in the file', () => {
    const tables: BackupTableRows = {
      user_profile: [{ id: 'u1' }],
      accounts: [{ id: 'acc-cash', ...u }, { id: 'acc-bank', ...u }],
      transactions: [
        {
          id: 'txn-parent',
          ...u,
          outflow_account_id: 'acc-cash',
        },
        {
          id: 'txn-child',
          ...u,
          outflow_account_id: 'acc-bank',
          linked_transaction_id: 'txn-parent',
        },
      ],
    };
    expect(findBackupIntegrityProblem(tables)).toBeNull();
  });

  it('refuses a transaction linked to itself', () => {
    const tables: BackupTableRows = {
      user_profile: [{ id: 'u1' }],
      accounts: [{ id: 'acc-cash', ...u }],
      transactions: [
        {
          id: 'txn-1',
          ...u,
          outflow_account_id: 'acc-cash',
          linked_transaction_id: 'txn-1',
        },
      ],
    };
    expect(findBackupIntegrityProblem(tables)).toBe(RESTORE_ORPHAN_MESSAGE);
  });

  it('ignores omitted optional refs (older files)', () => {
    const tables: BackupTableRows = {
      user_profile: [{ id: 'u1' }],
      accounts: [{ id: 'acc-cash', ...u }],
      transactions: [{ id: 'txn-1', ...u, outflow_account_id: 'acc-cash' }],
    };
    expect(findBackupIntegrityProblem(tables)).toBeNull();
  });

  it('accepts older files that omit the budgets table', () => {
    const tables: BackupTableRows = {
      user_profile: [{ id: 'u1' }],
      categories: [{ id: 'cat-food', ...u }],
    };
    expect(findBackupIntegrityProblem(tables)).toBeNull();
  });

  it('accepts a leftover parent plus subcategory slice', () => {
    const tables: BackupTableRows = {
      user_profile: [{ id: 'u1' }],
      categories: [{ id: 'cat-groc', ...u }],
      subcategories: [{ id: 'sub-fruit', ...u, category_id: 'cat-groc' }],
      budgets: [
        {
          id: 'bud-groc',
          ...u,
          category_id: 'cat-groc',
          subcategory_id: null,
          parent_budget_id: null,
        },
        {
          id: 'bud-fruit',
          ...u,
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
      categories: [{ id: 'cat-food', ...u }],
      budgets: [{ id: 'bud-1', ...u, category_id: 'cat-missing' }],
    };
    expect(findBackupIntegrityProblem(tables)).toBe(RESTORE_ORPHAN_MESSAGE);
  });

  it('accepts older files that omit bill tracker tables', () => {
    const tables: BackupTableRows = {
      user_profile: [{ id: 'u1' }],
      accounts: [{ id: 'acc-cash', ...u }],
    };
    expect(findBackupIntegrityProblem(tables)).toBeNull();
  });

  it('accepts a tracker with cycle, payment, note, and note file', () => {
    const tables: BackupTableRows = {
      user_profile: [{ id: 'u1' }],
      bill_trackers: [{ id: 'bt-1', ...u }],
      bill_tracker_cycles: [{ id: 'cyc-1', ...u, tracker_id: 'bt-1' }],
      bill_tracker_payments: [{ id: 'pay-1', ...u, cycle_id: 'cyc-1' }],
      bill_tracker_notes: [{ id: 'note-1', ...u, tracker_id: 'bt-1' }],
      bill_tracker_note_attachments: [
        { id: 'att-1', ...u, bill_tracker_note_id: 'note-1' },
      ],
    };
    expect(findBackupIntegrityProblem(tables)).toBeNull();
  });

  it('refuses a cycle whose tracker is not in the file', () => {
    const tables: BackupTableRows = {
      user_profile: [{ id: 'u1' }],
      bill_trackers: [{ id: 'bt-1', ...u }],
      bill_tracker_cycles: [
        { id: 'cyc-1', ...u, tracker_id: 'bt-missing' },
      ],
    };
    expect(findBackupIntegrityProblem(tables)).toBe(RESTORE_ORPHAN_MESSAGE);
  });

  it('refuses a fingerprint that points at a missing transaction', () => {
    const tables: BackupTableRows = {
      user_profile: [{ id: 'u1' }],
      accounts: [{ id: 'acc-cash', ...u }],
      transactions: [{ id: 'txn-1', ...u, outflow_account_id: 'acc-cash' }],
      sms_fingerprint_state: [
        { id: 'fp-1', ...u, fingerprint: 'x', transaction_id: 'txn-missing' },
      ],
    };
    expect(findBackupIntegrityProblem(tables)).toBe(RESTORE_ORPHAN_MESSAGE);
  });

  it('accepts a fingerprint with a null transaction_id', () => {
    const tables: BackupTableRows = {
      user_profile: [{ id: 'u1' }],
      sms_fingerprint_state: [
        { id: 'fp-1', ...u, fingerprint: 'x', transaction_id: null },
      ],
    };
    expect(findBackupIntegrityProblem(tables)).toBeNull();
  });

  it('refuses an attachment id that could escape the attachments folder', () => {
    const tables: BackupTableRows = {
      user_profile: [{ id: 'u1' }],
      accounts: [{ id: 'acc-cash', ...u }],
      transactions: [{ id: 'txn-1', ...u, outflow_account_id: 'acc-cash' }],
      transaction_attachments: [
        {
          id: '../secret',
          ...u,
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
      categories: [{ id: 'cat-groc', ...u }],
      budgets: [
        {
          id: 'bud-fruit',
          ...u,
          category_id: 'cat-groc',
          parent_budget_id: 'bud-missing',
        },
      ],
    };
    expect(findBackupIntegrityProblem(tables)).toBe(RESTORE_ORPHAN_MESSAGE);
  });

  it('refuses cap rules / rates / overrides whose parent is not in the file', () => {
    const base = {
      user_profile: [{ id: 'u1' }],
      accounts: [{ id: 'acc-card', ...u }],
      cashback_cap_rules: [{ id: 'cap-1', ...u, account_id: 'acc-card' }],
    };
    expect(
      findBackupIntegrityProblem({
        ...base,
        cashback_cap_rules: [{ id: 'cap-1', ...u, account_id: 'acc-missing' }],
      }),
    ).toBe(RESTORE_ORPHAN_MESSAGE);
    expect(
      findBackupIntegrityProblem({
        ...base,
        cashback_cap_rule_rates: [{ rule_id: 'cap-missing', percent_bp: 500 }],
      }),
    ).toBe(RESTORE_ORPHAN_MESSAGE);
    expect(
      findBackupIntegrityProblem({
        ...base,
        cashback_cap_period_overrides: [
          { rule_id: 'cap-missing', period_start_iso: '2026-08-01' },
        ],
      }),
    ).toBe(RESTORE_ORPHAN_MESSAGE);
    expect(
      findBackupIntegrityProblem({
        ...base,
        cashback_cap_rule_rates: [{ rule_id: 'cap-1', percent_bp: 500 }],
        cashback_cap_period_overrides: [
          { rule_id: 'cap-1', period_start_iso: '2026-08-01' },
        ],
      }),
    ).toBeNull();
  });

  it('refuses an account type that is not in the file', () => {
    expect(
      findBackupIntegrityProblem(
        profileTables({
          account_types: [{ ...u, name: 'Bank' }],
          accounts: [{ id: 'acc-1', ...u, type: 'Card' }],
        }),
      ),
    ).toBe(RESTORE_ACCOUNT_TYPE_MESSAGE);
    expect(
      findBackupIntegrityProblem(
        profileTables({
          account_types: [{ ...u, name: 'Bank' }],
          accounts: [{ id: 'acc-1', ...u, type: 'Bank' }],
        }),
      ),
    ).toBeNull();
    expect(
      findBackupIntegrityProblem(
        profileTables({
          account_types: [{ ...u, name: ' Bank ' }],
          accounts: [{ id: 'acc-1', ...u, type: 'Bank' }],
        }),
      ),
    ).toBeNull();
    expect(
      findBackupIntegrityProblem(
        profileTables({
          accounts: [{ id: 'acc-1', ...u, type: null }],
        }),
      ),
    ).toBeNull();
  });

  it('refuses null or blank account_types rows', () => {
    expect(
      findBackupIntegrityProblem(
        profileTables({ account_types: [{ ...u, name: '   ' }] }),
      ),
    ).toBe(RESTORE_ACCOUNT_TYPE_MESSAGE);
    expect(
      findBackupIntegrityProblem(
        profileTables({ account_types: [{ ...u, name: null }] }),
      ),
    ).toBe(RESTORE_ACCOUNT_TYPE_MESSAGE);
  });

  it('refuses rows whose user_id is foreign or missing', () => {
    expect(
      findBackupIntegrityProblem(
        profileTables({
          accounts: [{ id: 'acc-1', user_id: 'other-user' }],
        }),
      ),
    ).toBe(RESTORE_FOREIGN_USER_MESSAGE);
    expect(
      findBackupIntegrityProblem(
        profileTables({
          accounts: [{ id: 'acc-1' }],
        }),
      ),
    ).toBe(RESTORE_FOREIGN_USER_MESSAGE);
    expect(
      findBackupIntegrityProblem(
        profileTables({
          accounts: [{ id: 'acc-1', user_id: null }],
        }),
      ),
    ).toBe(RESTORE_FOREIGN_USER_MESSAGE);
  });

  it('allows tables without a user_id column (cap rates and overrides)', () => {
    expect(
      findBackupIntegrityProblem(
        profileTables({
          accounts: [{ id: 'acc-card', ...u }],
          cashback_cap_rules: [{ id: 'cap-1', ...u, account_id: 'acc-card' }],
          cashback_cap_rule_rates: [{ rule_id: 'cap-1', percent_bp: 500 }],
          cashback_cap_period_overrides: [
            { rule_id: 'cap-1', period_start_iso: '2026-08-01' },
          ],
        }),
      ),
    ).toBeNull();
  });

  it('refuses duplicate attachment ids across attachment tables', () => {
    const tables = profileTables({
      accounts: [{ id: 'acc-cash', ...u }],
      account_notes: [{ id: 'note-1', ...u, account_id: 'acc-cash' }],
      transactions: [{ id: 'txn-1', ...u, outflow_account_id: 'acc-cash' }],
      transaction_attachments: [
        { id: 'att-1', ...u, transaction_id: 'txn-1' },
      ],
      account_note_attachments: [
        { id: 'att-1', ...u, account_note_id: 'note-1' },
      ],
    });
    expect(findBackupIntegrityProblem(tables)).toBe(
      RESTORE_DUPLICATE_ATTACHMENT_MESSAGE,
    );
  });

  it('refuses untrimmed attachment ids', () => {
    const tables = profileTables({
      accounts: [{ id: 'acc-cash', ...u }],
      transactions: [{ id: 'txn-1', ...u, outflow_account_id: 'acc-cash' }],
      transaction_attachments: [
        { id: ' att-1 ', ...u, transaction_id: 'txn-1' },
      ],
    });
    expect(findBackupIntegrityProblem(tables)).toBe(
      RESTORE_UNSAFE_ATTACHMENT_MESSAGE,
    );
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
