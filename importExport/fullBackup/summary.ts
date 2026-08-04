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
  const attachments = txnAtt.length + noteAtt.length;
  for (const row of [...txnAtt, ...noteAtt]) {
    const size = row.byte_size;
    if (typeof size === 'number' && Number.isFinite(size) && size >= 0) {
      attachmentsBytes += size;
    }
  }

  return { masters, transactions, attachments, attachmentsBytes };
}

/** Recompute from tables so preview matches restore payload. */
export function buildBackupSummaryFromFile(
  file: FullBackupFileV1,
): FullBackupCounts {
  return computeCountsFromTables(file.tables);
}

export function formatAttachmentBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}
