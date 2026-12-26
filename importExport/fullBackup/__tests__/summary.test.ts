import {
  buildBackupSummaryFromFile,
  computeCountsFromTables,
  liveFeatureWipeWarnings,
  type LiveFeatureCounts,
} from '../summary';
import type { FullBackupCounts, FullBackupFileV1 } from '../types';

function emptyCounts(): FullBackupCounts {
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

function emptyLive(): LiveFeatureCounts {
  return {
    budgets: 0,
    billTrackers: 0,
    accountNotes: 0,
    smsFingerprints: 0,
    smsMappings: 0,
    payeeAliases: 0,
    cashbackCapRules: 0,
    bankCheckDays: 0,
    attachments: 0,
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
      cashback_cap_rules: [{ id: 'cap-1' }],
      bank_check_days: [{ id: 'bank-1' }, { id: 'bank-2' }],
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
    expect(counts.transactionAttachments).toBe(2);
    expect(counts.accountNoteAttachments).toBe(1);
    expect(counts.billTrackerNoteAttachments).toBe(1);
    expect(counts.budgets).toBe(0);
    expect(counts.billTrackers).toBe(0);
    expect(counts.accountNotes).toBe(0);
    expect(counts.smsFingerprints).toBe(0);
    expect(counts.smsMappings).toBe(0);
    expect(counts.payeeAliases).toBe(0);
    expect(counts.cashbackCapRules).toBe(1);
    expect(counts.bankCheckDays).toBe(2);
  });

  it('counts budgets, trackers, notes, SMS memory, mappings, and payee aliases from tables', () => {
    const counts = computeCountsFromTables({
      budgets: [{ id: 'b1' }, { id: 'b2' }],
      bill_trackers: [{ id: 't1' }],
      bill_tracker_cycles: [{ id: 'c1' }, { id: 'c2' }],
      bill_tracker_payments: [{ id: 'p1' }],
      bill_tracker_notes: [{ id: 'n1' }],
      account_notes: [{ id: 'n2' }],
      sms_fingerprint_state: [{ fingerprint: 'a' }, { fingerprint: 'b' }],
      sms_mappings: [{ id: 'm1' }, { id: 'm2' }, { id: 'm3' }],
      payee_aliases: [{ id: 'al1' }],
      sms_sync_state: [{ user_id: 'u1' }],
      master_scope_settings: [{ id: 'ms1' }],
      sms_account_keywords: [{ id: 'k1' }, { id: 'k2' }],
      recurring_template_tags: [{ template_id: 'r1', tag_id: 't1' }],
      transaction_tags: [{ transaction_id: 'tx1', tag_id: 't1' }],
      cashback_cap_rule_rates: [{ rule_id: 'cap1', percent_bp: 500 }],
      cashback_cap_period_overrides: [{ rule_id: 'cap1' }],
    });
    expect(counts.budgets).toBe(2);
    expect(counts.billTrackers).toBe(1);
    expect(counts.billTrackerCycles).toBe(2);
    expect(counts.billTrackerPayments).toBe(1);
    expect(counts.billTrackerNotes).toBe(1);
    expect(counts.accountNotes).toBe(1);
    expect(counts.smsFingerprints).toBe(2);
    expect(counts.smsMappings).toBe(3);
    expect(counts.payeeAliases).toBe(1);
    expect(counts.smsSyncState).toBe(1);
    expect(counts.masterScopeSettings).toBe(1);
    expect(counts.smsAccountKeywords).toBe(2);
    expect(counts.recurringTemplateTags).toBe(1);
    expect(counts.transactionTags).toBe(1);
    expect(counts.cashbackCapRuleRates).toBe(1);
    expect(counts.cashbackCapPeriodOverrides).toBe(1);
  });
});

describe('buildBackupSummaryFromFile', () => {
  it('prefers recomputed counts from tables for honesty', () => {
    const file: FullBackupFileV1 = {
      formatVersion: 1,
      schemaVersion: 16,
      exportedAt: '2026-08-02T10:00:00.000Z',
      counts: {
        ...emptyCounts(),
        masters: { ...emptyCounts().masters, accounts: 99 },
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
    expect(summary.transactionAttachments).toBe(1);
  });
});

describe('liveFeatureWipeWarnings', () => {
  it('warns when the file has none and the live DB has rows', () => {
    const warnings = liveFeatureWipeWarnings(emptyLive(), {
      ...emptyLive(),
      budgets: 2,
      billTrackers: 1,
      smsFingerprints: 3,
      smsMappings: 2,
    });
    expect(warnings).toHaveLength(4);
    expect(warnings[0]).toMatch(/no budgets/i);
    expect(warnings[1]).toMatch(/no bill trackers/i);
    expect(warnings[2]).toMatch(/no SMS memory/i);
    expect(warnings[3]).toMatch(/no SMS mappings/i);
  });

  it('warns about live cap rules, bank check days and attachments missing from the file', () => {
    const warnings = liveFeatureWipeWarnings(emptyLive(), {
      ...emptyLive(),
      cashbackCapRules: 1,
      bankCheckDays: 2,
      attachments: 3,
    });
    expect(warnings).toHaveLength(3);
    expect(warnings[0]).toMatch(/no cashback cap rules/i);
    expect(warnings[1]).toMatch(/no bank check days/i);
    expect(warnings[2]).toMatch(/no attachment records/i);
  });

  it('warns about extra backed-up feature rows missing from an older file', () => {
    const warnings = liveFeatureWipeWarnings(emptyLive(), {
      ...emptyLive(),
      smsSyncState: 1,
      masterScopeSettings: 2,
      smsAccountKeywords: 3,
      recurringTemplateTags: 1,
      transactionTags: 2,
      billTrackerCycles: 1,
      billTrackerPayments: 1,
      billTrackerNotes: 1,
      cashbackCapRuleRates: 2,
      cashbackCapPeriodOverrides: 1,
    });
    expect(warnings).toHaveLength(10);
    expect(warnings.join(' ')).toMatch(/no SMS sync state/i);
    expect(warnings.join(' ')).toMatch(/no master scope settings/i);
    expect(warnings.join(' ')).toMatch(/no bill tracker cycles/i);
    expect(warnings.join(' ')).toMatch(/no cashback cap rule rates/i);
  });

  it('warns per attachment table when the file has other attachments', () => {
    const warnings = liveFeatureWipeWarnings(
      {
        ...emptyLive(),
        attachments: 1,
        transactionAttachments: 0,
        accountNoteAttachments: 1,
        billTrackerNoteAttachments: 0,
      },
      {
        ...emptyLive(),
        attachments: 4,
        transactionAttachments: 2,
        accountNoteAttachments: 1,
        billTrackerNoteAttachments: 1,
      },
    );
    expect(warnings).toHaveLength(2);
    expect(warnings[0]).toMatch(/no transaction attachment records/i);
    expect(warnings[1]).toMatch(/no bill tracker note attachment records/i);
  });

  it('is silent when the file has the feature or live is empty', () => {
    expect(
      liveFeatureWipeWarnings(
        { ...emptyLive(), budgets: 1 },
        { ...emptyLive(), budgets: 4 },
      ),
    ).toEqual([]);
    expect(liveFeatureWipeWarnings(emptyLive(), emptyLive())).toEqual([]);
    expect(liveFeatureWipeWarnings(emptyLive(), null)).toEqual([]);
  });
});
