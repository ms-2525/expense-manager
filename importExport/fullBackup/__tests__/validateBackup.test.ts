import {
  parseBackupFile,
  validateBackupForRestore,
} from '../parseBackup';
import type { FullBackupFileV1 } from '../types';

function minimalBackup(
  overrides: Partial<FullBackupFileV1> = {},
): FullBackupFileV1 {
  return {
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
      budgets: 0,
      billTrackers: 0,
      accountNotes: 0,
      smsFingerprints: 0,
      smsMappings: 0,
      payeeAliases: 0,
    },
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
    }
  });

  it('rejects unknown formatVersion', () => {
    const result = parseBackupFile(
      JSON.stringify(minimalBackup({ formatVersion: 99 as 1 })),
    );
    expect(result.ok).toBe(false);
  });
});

describe('validateBackupForRestore', () => {
  it('allows older or equal schemaVersion (forward only)', () => {
    expect(
      validateBackupForRestore(minimalBackup({ schemaVersion: 15 }), 16).ok,
    ).toBe(true);
    expect(
      validateBackupForRestore(minimalBackup({ schemaVersion: 16 }), 16).ok,
    ).toBe(true);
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
          transactions: [{ id: 't1', outflow_account_id: 'acc-missing' }],
        },
      }),
      16,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toMatch(/broken links/i);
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
