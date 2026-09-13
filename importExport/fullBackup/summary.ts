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
  if (file.budgets === 0 && live.budgets > 0) {
    warnings.push(
      `This backup has no budgets. The ${live.budgets} budget(s) on this phone will be deleted.`,
    );
  }
  if (file.billTrackers === 0 && live.billTrackers > 0) {
    warnings.push(
      `This backup has no bill trackers. The ${live.billTrackers} tracker(s) on this phone will be deleted.`,
    );
  }
  if (file.accountNotes === 0 && live.accountNotes > 0) {
    warnings.push(
      `This backup has no account notes. The ${live.accountNotes} note(s) on this phone will be deleted.`,
    );
  }
  if (file.smsFingerprints === 0 && live.smsFingerprints > 0) {
    warnings.push(
      `This backup has no SMS memory. The ${live.smsFingerprints} saved SMS fingerprint(s) on this phone will be deleted.`,
    );
  }
  if (file.smsMappings === 0 && live.smsMappings > 0) {
    warnings.push(
      `This backup has no SMS mappings. The ${live.smsMappings} mapping(s) on this phone will be deleted.`,
    );
  }
  if (file.payeeAliases === 0 && live.payeeAliases > 0) {
    warnings.push(
      `This backup has no payee aliases. The ${live.payeeAliases} alias(es) on this phone will be deleted.`,
    );
  }
  return warnings;
}

export { formatAttachmentBytes } from '@/domain/attachments';
