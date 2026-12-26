import type {
  BackupTableRows,
  FullBackupCounts,
  FullBackupFileV1,
} from './types';

function emptyMasterCounts(): FullBackupCounts['masters'] {
  return {
    accounts: 0,
    accountTypes: 0,
    categories: 0,
    subcategories: 0,
    payees: 0,
    paymentModes: 0,
    tags: 0,
    cashbackRates: 0,
    recurringTemplates: 0,
  };
}

function emptyTxnCounts(): FullBackupCounts['transactions'] {
  return { income: 0, expense: 0, transfer: 0, total: 0 };
}

export function computeCountsFromTables(
  tables: BackupTableRows,
): FullBackupCounts {
  const masters = emptyMasterCounts();
  masters.accounts = tables.accounts?.length ?? 0;
  masters.accountTypes = tables.account_types?.length ?? 0;
  masters.categories = tables.categories?.length ?? 0;
  masters.subcategories = tables.subcategories?.length ?? 0;
  masters.payees = tables.payees?.length ?? 0;
  masters.paymentModes = tables.payment_modes?.length ?? 0;
  masters.tags = tables.tags?.length ?? 0;
  masters.cashbackRates = tables.cashback_rates?.length ?? 0;
  masters.recurringTemplates = tables.recurring_templates?.length ?? 0;

  const transactions = emptyTxnCounts();
  for (const row of tables.transactions ?? []) {
    const type = String(row.type ?? '');
    transactions.total += 1;
    if (type === 'income') transactions.income += 1;
    else if (type === 'expense') transactions.expense += 1;
    else if (type === 'transfer') transactions.transfer += 1;
  }

  let attachmentsBytes = 0;
  const txnAtt = tables.transaction_attachments ?? [];
  const noteAtt = tables.account_note_attachments ?? [];
  const trackerNoteAtt = tables.bill_tracker_note_attachments ?? [];
  const attachments = txnAtt.length + noteAtt.length + trackerNoteAtt.length;
  for (const row of [...txnAtt, ...noteAtt, ...trackerNoteAtt]) {
    const size = row.byte_size;
    if (typeof size === 'number' && Number.isFinite(size) && size >= 0) {
      attachmentsBytes += size;
    }
  }

  return {
    masters,
    transactions,
    attachments,
    attachmentsBytes,
    budgets: tables.budgets?.length ?? 0,
    billTrackers: tables.bill_trackers?.length ?? 0,
    accountNotes: tables.account_notes?.length ?? 0,
    smsFingerprints: tables.sms_fingerprint_state?.length ?? 0,
    smsMappings: tables.sms_mappings?.length ?? 0,
    payeeAliases: tables.payee_aliases?.length ?? 0,
    cashbackCapRules: tables.cashback_cap_rules?.length ?? 0,
    bankCheckDays: tables.bank_check_days?.length ?? 0,
    transactionAttachments: txnAtt.length,
    accountNoteAttachments: noteAtt.length,
    billTrackerNoteAttachments: trackerNoteAtt.length,
    smsSyncState: tables.sms_sync_state?.length ?? 0,
    masterScopeSettings: tables.master_scope_settings?.length ?? 0,
    smsAccountKeywords: tables.sms_account_keywords?.length ?? 0,
    recurringTemplateTags: tables.recurring_template_tags?.length ?? 0,
    transactionTags: tables.transaction_tags?.length ?? 0,
    billTrackerCycles: tables.bill_tracker_cycles?.length ?? 0,
    billTrackerPayments: tables.bill_tracker_payments?.length ?? 0,
    billTrackerNotes: tables.bill_tracker_notes?.length ?? 0,
    cashbackCapRuleRates: tables.cashback_cap_rule_rates?.length ?? 0,
    cashbackCapPeriodOverrides:
      tables.cashback_cap_period_overrides?.length ?? 0,
  };
}

/** Recompute from tables so preview matches restore payload. */
export function buildBackupSummaryFromFile(
  file: FullBackupFileV1,
): FullBackupCounts {
  return computeCountsFromTables(file.tables);
}

export type LiveFeatureCounts = Pick<
  FullBackupCounts,
  | 'budgets'
  | 'billTrackers'
  | 'accountNotes'
  | 'smsFingerprints'
  | 'smsMappings'
  | 'payeeAliases'
  | 'cashbackCapRules'
  | 'bankCheckDays'
  | 'attachments'
  | 'transactionAttachments'
  | 'accountNoteAttachments'
  | 'billTrackerNoteAttachments'
  | 'smsSyncState'
  | 'masterScopeSettings'
  | 'smsAccountKeywords'
  | 'recurringTemplateTags'
  | 'transactionTags'
  | 'billTrackerCycles'
  | 'billTrackerPayments'
  | 'billTrackerNotes'
  | 'cashbackCapRuleRates'
  | 'cashbackCapPeriodOverrides'
>;

/**
 * Restore is full replace. An older file that omits a feature still deletes
 * live rows. Callers must show this before confirm.
 */
export function liveFeatureWipeWarnings(
  file: LiveFeatureCounts,
  live: LiveFeatureCounts | null,
): string[] {
  if (!live) return [];
  const warnings: string[] = [];
  const warn = (
    fileCount: number,
    liveCount: number,
    phrase: string,
    noun: string,
  ) => {
    if (fileCount === 0 && liveCount > 0) {
      warnings.push(
        `This backup has no ${phrase}. The ${liveCount} ${noun} on this phone will be deleted.`,
      );
    }
  };

  warn(
    file.budgets,
    live.budgets,
    'budgets',
    'budget(s)',
  );
  warn(
    file.billTrackers,
    live.billTrackers,
    'bill trackers',
    'tracker(s)',
  );
  warn(
    file.billTrackerCycles,
    live.billTrackerCycles,
    'bill tracker cycles',
    'tracker cycle(s)',
  );
  warn(
    file.billTrackerPayments,
    live.billTrackerPayments,
    'bill tracker payments',
    'tracker payment(s)',
  );
  warn(
    file.billTrackerNotes,
    live.billTrackerNotes,
    'bill tracker notes',
    'tracker note(s)',
  );
  warn(
    file.accountNotes,
    live.accountNotes,
    'account notes',
    'note(s)',
  );
  warn(
    file.smsFingerprints,
    live.smsFingerprints,
    'SMS memory',
    'saved SMS fingerprint(s)',
  );
  warn(
    file.smsMappings,
    live.smsMappings,
    'SMS mappings',
    'mapping(s)',
  );
  warn(
    file.smsSyncState,
    live.smsSyncState,
    'SMS sync state',
    'saved SMS sync mark(s)',
  );
  warn(
    file.smsAccountKeywords,
    live.smsAccountKeywords,
    'SMS account keywords',
    'SMS account keyword(s)',
  );
  warn(
    file.payeeAliases,
    live.payeeAliases,
    'payee aliases',
    'alias(es)',
  );
  warn(
    file.cashbackCapRules,
    live.cashbackCapRules,
    'cashback cap rules',
    'cap rule(s)',
  );
  warn(
    file.cashbackCapRuleRates,
    live.cashbackCapRuleRates,
    'cashback cap rule rates',
    'cap rate(s)',
  );
  warn(
    file.cashbackCapPeriodOverrides,
    live.cashbackCapPeriodOverrides,
    'cashback cap period overrides',
    'cap period override(s)',
  );
  warn(
    file.bankCheckDays,
    live.bankCheckDays,
    'bank check days',
    'saved bank day(s)',
  );
  warn(
    file.masterScopeSettings,
    live.masterScopeSettings,
    'master scope settings',
    'saved master scope setting(s)',
  );
  warn(
    file.recurringTemplateTags,
    live.recurringTemplateTags,
    'recurring template tags',
    'recurring template tag link(s)',
  );
  warn(
    file.transactionTags,
    live.transactionTags,
    'transaction tags',
    'transaction tag link(s)',
  );

  if (file.attachments === 0 && live.attachments > 0) {
    warnings.push(
      `This backup has no attachment records. The ${live.attachments} attachment record(s) on this phone will be deleted and their files cleared.`,
    );
  } else if (file.attachments > 0) {
    const warnAttachments = (
      fileCount: number,
      liveCount: number,
      phrase: string,
      noun: string,
    ) => {
      if (fileCount === 0 && liveCount > 0) {
        warnings.push(
          `This backup has no ${phrase}. The ${liveCount} ${noun} on this phone will be deleted and their files cleared.`,
        );
      }
    };
    warnAttachments(
      file.transactionAttachments,
      live.transactionAttachments,
      'transaction attachment records',
      'transaction attachment record(s)',
    );
    warnAttachments(
      file.accountNoteAttachments,
      live.accountNoteAttachments,
      'account note attachment records',
      'account note attachment record(s)',
    );
    warnAttachments(
      file.billTrackerNoteAttachments,
      live.billTrackerNoteAttachments,
      'bill tracker note attachment records',
      'bill tracker note attachment record(s)',
    );
  }
  return warnings;
}

export { formatAttachmentBytes } from '@/domain/attachments';
