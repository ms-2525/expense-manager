import {
  assertBackupFileShape,
  parseBackupFile,
  validateBackupForRestore,
} from '../parseBackup';
import {
  BACKUP_TOO_LARGE_MESSAGE,
  MAX_BACKUP_CELL_CHARS,
  MAX_BACKUP_FILE_BYTES,
  MAX_BACKUP_TABLE_ROWS,
  MIN_RESTORABLE_SCHEMA_VERSION,
  RESTORE_TOO_OLD_MESSAGE,
  type FullBackupCounts,
  type FullBackupFileV1,
} from '../types';

function baseCounts(): FullBackupCounts {
  return {
    masters: {
      accounts: 0,
      accountTypes: 0,
      categories: 0,
      subcategories: 0,
      payees: 0,
      paymentModes: 0,
      tags: 0,
      cashbackRates: 0,
      recurringTemplates: 0,
    },
    transactions: { income: 0, expense: 0, transfer: 0, total: 0 },
    attachments: 0,
    attachmentsBytes: 0,
    budgets: 0,
    billTrackers: 0,
    accountNotes: 0,
    smsFingerprints: 0,
    smsMappings: 0,
    payeeAliases: 0,
    cashbackCapRules: 0,
    bankCheckDays: 0,
    transactionAttachments: 0,
    accountNoteAttachments: 0,
    billTrackerNoteAttachments: 0,
    smsSyncState: 0,
    masterScopeSettings: 0,
    smsAccountKeywords: 0,
    recurringTemplateTags: 0,
    transactionTags: 0,
    billTrackerCycles: 0,
    billTrackerPayments: 0,
    billTrackerNotes: 0,
    cashbackCapRuleRates: 0,
    cashbackCapPeriodOverrides: 0,
  };
}

function minimalBackup(
  overrides: Partial<FullBackupFileV1> = {},
): FullBackupFileV1 {
  return {
    formatVersion: 1,
    schemaVersion: 16,
    exportedAt: '2026-08-02T10:00:00.000Z',
    counts: baseCounts(),
    tables: {
      user_profile: [{ id: 'u1' }],
    },
    ...overrides,
  };
}

describe('parseBackupFile', () => {
  it('accepts a valid v1 JSON string', () => {
    const raw = JSON.stringify(minimalBackup());
    const result = parseBackupFile(raw);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.file.formatVersion).toBe(1);
      expect(result.file.schemaVersion).toBe(16);
    }
  });

  it('rejects corrupt JSON', () => {
    const result = parseBackupFile('{not json');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toMatch(/invalid|corrupt/i);
  });

  it('accepts older JSON that omits the extra count keys', () => {
    const raw = JSON.stringify({
      formatVersion: 1,
      schemaVersion: 16,
      exportedAt: '2026-08-02T10:00:00.000Z',
      counts: {
        masters: {
          accounts: 0,
          accountTypes: 0,
          categories: 0,
          subcategories: 0,
          payees: 0,
          paymentModes: 0,
          tags: 0,
          cashbackRates: 0,
          recurringTemplates: 0,
        },
        transactions: { income: 0, expense: 0, transfer: 0, total: 0 },
        attachments: 0,
        attachmentsBytes: 0,
      },
      tables: { user_profile: [{ id: 'u1' }] },
    });
    const result = parseBackupFile(raw);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.file.counts.budgets).toBe(0);
      expect(result.file.counts.billTrackers).toBe(0);
      expect(result.file.counts.cashbackCapRules).toBe(0);
      expect(result.file.counts.bankCheckDays).toBe(0);
      expect(result.file.counts.attachments).toBe(0);
      expect(result.file.counts.transactionAttachments).toBe(0);
      expect(result.file.counts.billTrackerCycles).toBe(0);
      expect(result.file.counts.masterScopeSettings).toBe(0);
    }
  });

  it('rejects unknown formatVersion', () => {
    const result = parseBackupFile(
      JSON.stringify(minimalBackup({ formatVersion: 99 as 1 })),
    );
    expect(result.ok).toBe(false);
  });

  it('rejects a schemaVersion older than the format-v1 floor', () => {
    const result = parseBackupFile(
      JSON.stringify(
        minimalBackup({
          schemaVersion: MIN_RESTORABLE_SCHEMA_VERSION - 1,
        }),
      ),
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toBe(RESTORE_TOO_OLD_MESSAGE);
  });

  it('rejects an oversized raw string before parsing', () => {
    const result = parseBackupFile('x'.repeat(MAX_BACKUP_FILE_BYTES + 1));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toBe(BACKUP_TOO_LARGE_MESSAGE);
  });

  it('rejects an absurd cell string size after parsing', () => {
    const raw = JSON.stringify(
      minimalBackup({
        tables: {
          user_profile: [
            { id: 'u1', display_name: 'x'.repeat(MAX_BACKUP_CELL_CHARS + 1) },
          ],
        },
      }),
    );
    const result = parseBackupFile(raw);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toBe(BACKUP_TOO_LARGE_MESSAGE);
  });

  it('rejects an absurd total row count', () => {
    expect(() =>
      assertBackupFileShape(
        minimalBackup({
          tables: {
            accounts: new Array(MAX_BACKUP_TABLE_ROWS + 1).fill({}),
          },
        }),
      ),
    ).toThrow(BACKUP_TOO_LARGE_MESSAGE);
  });
});

describe('validateBackupForRestore', () => {
  it('allows schemaVersion from the floor through the app version', () => {
    expect(
      validateBackupForRestore(
        minimalBackup({ schemaVersion: MIN_RESTORABLE_SCHEMA_VERSION }),
        16,
      ).ok,
    ).toBe(true);
    expect(
      validateBackupForRestore(minimalBackup({ schemaVersion: 16 }), 16).ok,
    ).toBe(true);
    expect(
      validateBackupForRestore(minimalBackup({ schemaVersion: 30 }), 38).ok,
    ).toBe(true);
  });

  it('blocks schemaVersion below the format-v1 floor', () => {
    const result = validateBackupForRestore(
      minimalBackup({ schemaVersion: MIN_RESTORABLE_SCHEMA_VERSION - 1 }),
      16,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toBe(RESTORE_TOO_OLD_MESSAGE);
  });

  it('blocks newer schemaVersion', () => {
    const result = validateBackupForRestore(
      minimalBackup({ schemaVersion: 17 }),
      16,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toMatch(/newer|update/i);
  });

  it('blocks a file with no user profile', () => {
    const result = validateBackupForRestore(
      minimalBackup({ tables: {} }),
      16,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toMatch(/user_profile/i);
  });

  it('blocks a transaction that points at a missing account', () => {
    const result = validateBackupForRestore(
      minimalBackup({
        tables: {
          user_profile: [{ id: 'u1' }],
          transactions: [
            { id: 't1', user_id: 'u1', outflow_account_id: 'acc-missing' },
          ],
        },
      }),
      16,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toMatch(/broken links/i);
  });

  it('blocks an account whose account type is missing from the file', () => {
    const result = validateBackupForRestore(
      minimalBackup({
        tables: {
          user_profile: [{ id: 'u1' }],
          account_types: [{ user_id: 'u1', name: 'Bank' }],
          accounts: [{ id: 'acc-1', user_id: 'u1', type: 'Card' }],
        },
      }),
      16,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toMatch(/account type/i);
  });

  it('allows a pre-budget file (no budgets table) on the current schema', () => {
    expect(
      validateBackupForRestore(minimalBackup({ schemaVersion: 27 }), 28).ok,
    ).toBe(true);
  });

  it('allows a pre-bill-tracker file on the current schema', () => {
    expect(
      validateBackupForRestore(minimalBackup({ schemaVersion: 28 }), 29).ok,
    ).toBe(true);
  });
});
