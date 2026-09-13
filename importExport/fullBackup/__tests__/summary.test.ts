import {
  buildBackupSummaryFromFile,
  computeCountsFromTables,
  liveFeatureWipeWarnings,
} from '../summary';
import type { FullBackupFileV1 } from '../types';

describe('computeCountsFromTables', () => {
  it('counts masters, I/E/T, and attachment bytes', () => {
    const counts = computeCountsFromTables({
      accounts: [{ id: 'a1' }, { id: 'a2' }],
      account_types: [{ name: 'Bank' }],
      categories: [{ id: 'c1' }],
      subcategories: [],
      payees: [],
      payment_modes: [],
      tags: [],
      cashback_rates: [],
      recurring_templates: [{ id: 'r1' }],
      transactions: [
        { type: 'expense' },
        { type: 'expense' },
        { type: 'income' },
        { type: 'transfer' },
      ],
      transaction_attachments: [
        { byte_size: 1024 },
        { byte_size: 2048 },
      ],
      account_note_attachments: [{ byte_size: 512 }],
      bill_tracker_note_attachments: [{ byte_size: 256 }],
    });
    expect(counts.masters.accounts).toBe(2);
    expect(counts.masters.accountTypes).toBe(1);
    expect(counts.masters.categories).toBe(1);
    expect(counts.masters.recurringTemplates).toBe(1);
    expect(counts.transactions).toEqual({
      income: 1,
      expense: 2,
      transfer: 1,
      total: 4,
    });
    expect(counts.attachments).toBe(4);
    expect(counts.attachmentsBytes).toBe(3840);
    expect(counts.budgets).toBe(0);
    expect(counts.billTrackers).toBe(0);
    expect(counts.accountNotes).toBe(0);
    expect(counts.smsFingerprints).toBe(0);
    expect(counts.smsMappings).toBe(0);
    expect(counts.payeeAliases).toBe(0);
  });

  it('counts budgets, trackers, notes, SMS memory, mappings, and payee aliases from tables', () => {
    const counts = computeCountsFromTables({
      budgets: [{ id: 'b1' }, { id: 'b2' }],
      bill_trackers: [{ id: 't1' }],
      bill_tracker_cycles: [{ id: 'c1' }, { id: 'c2' }],
      account_notes: [{ id: 'n1' }],
      sms_fingerprint_state: [{ fingerprint: 'a' }, { fingerprint: 'b' }],
      sms_mappings: [{ id: 'm1' }, { id: 'm2' }, { id: 'm3' }],
      payee_aliases: [{ id: 'al1' }],
    });
    expect(counts.budgets).toBe(2);
    expect(counts.billTrackers).toBe(1);
    expect(counts.accountNotes).toBe(1);
    expect(counts.smsFingerprints).toBe(2);
    expect(counts.smsMappings).toBe(3);
    expect(counts.payeeAliases).toBe(1);
  });
});

describe('buildBackupSummaryFromFile', () => {
  it('prefers recomputed counts from tables for honesty', () => {
    const file: FullBackupFileV1 = {
      formatVersion: 1,
      schemaVersion: 16,
      exportedAt: '2026-08-02T10:00:00.000Z',
      counts: {
        masters: {
          accounts: 99,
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
        accounts: [{ id: 'a1' }],
        transactions: [{ type: 'expense' }],
        transaction_attachments: [{ byte_size: 500 }],
      },
    };
    const summary = buildBackupSummaryFromFile(file);
    expect(summary.masters.accounts).toBe(1);
    expect(summary.transactions.expense).toBe(1);
    expect(summary.attachments).toBe(1);
    expect(summary.attachmentsBytes).toBe(500);
  });
});

describe('liveFeatureWipeWarnings', () => {
  const empty = {
    budgets: 0,
    billTrackers: 0,
    accountNotes: 0,
    smsFingerprints: 0,
    smsMappings: 0,
    payeeAliases: 0,
  };

  it('warns when the file has none and the live DB has rows', () => {
    const warnings = liveFeatureWipeWarnings(empty, {
      budgets: 2,
      billTrackers: 1,
      accountNotes: 0,
      smsFingerprints: 3,
      smsMappings: 2,
      payeeAliases: 0,
    });
    expect(warnings).toHaveLength(4);
    expect(warnings[0]).toMatch(/no budgets/i);
    expect(warnings[1]).toMatch(/no bill trackers/i);
    expect(warnings[2]).toMatch(/no SMS memory/i);
    expect(warnings[3]).toMatch(/no SMS mappings/i);
  });

  it('is silent when the file has the feature or live is empty', () => {
    expect(
      liveFeatureWipeWarnings(
        {
          budgets: 1,
          billTrackers: 0,
          accountNotes: 0,
          smsFingerprints: 0,
          smsMappings: 0,
          payeeAliases: 0,
        },
        {
          budgets: 4,
          billTrackers: 0,
          accountNotes: 0,
          smsFingerprints: 0,
          smsMappings: 0,
          payeeAliases: 0,
        },
      ),
    ).toEqual([]);
    expect(liveFeatureWipeWarnings(empty, empty)).toEqual([]);
    expect(liveFeatureWipeWarnings(empty, null)).toEqual([]);
  });
});


