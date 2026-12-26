/**
 * Referential checks for full restore. Pure — no SQLite.
 * Used before replace so a broken file never deletes the live ledger.
 */

import { isSafeAttachmentId } from '@/domain/attachments';

import { resolveBackupUserId } from './remap';
import { TABLE_COLUMNS } from './tableColumns';
import { BACKUP_TABLE_KEYS, type BackupTableRows } from './types';

export const RESTORE_MISSING_PROFILE_MESSAGE = 'Backup is missing user_profile.';

export const RESTORE_ORPHAN_MESSAGE =
  'This backup has broken links (a transaction or note points to something that is not in the file). Your ledger was not changed.';

export const RESTORE_ACCOUNT_TYPE_MESSAGE =
  'This backup has an account that points to a missing account type. Your ledger was not changed.';

export const RESTORE_FOREIGN_USER_MESSAGE =
  'This backup has rows that belong to a different user. Your ledger was not changed.';

export const RESTORE_DUPLICATE_ATTACHMENT_MESSAGE =
  'This backup has duplicate attachment ids. Your ledger was not changed.';

export const RESTORE_UNSAFE_ATTACHMENT_MESSAGE =
  'This backup has an invalid attachment path. Your ledger was not changed.';

const ATTACHMENT_TABLES = [
  'transaction_attachments',
  'account_note_attachments',
  'bill_tracker_note_attachments',
] as const;

export function assertForeignKeyCheckResult(result: {
  threw: boolean;
  rows?: unknown[];
}): void {
  if (result.threw) {
    throw new Error(RESTORE_ORPHAN_MESSAGE);
  }
  if (Array.isArray(result.rows) && result.rows.length > 0) {
    throw new Error(RESTORE_ORPHAN_MESSAGE);
  }
}

function collectIds(
  rows: Record<string, unknown>[] | undefined,
  column = 'id',
): Set<string> {
  const out = new Set<string>();
  for (const row of rows ?? []) {
    const raw = row[column];
    if (typeof raw === 'string' && raw.trim().length > 0) {
      out.add(raw.trim());
    }
  }
  return out;
}

function refId(row: Record<string, unknown>, column: string): string | null {
  const raw = row[column];
  if (raw == null) return null;
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function hasMissingRef(
  rows: Record<string, unknown>[] | undefined,
  column: string,
  allowed: Set<string>,
): boolean {
  for (const row of rows ?? []) {
    const id = refId(row, column);
    if (id != null && !allowed.has(id)) return true;
  }
  return false;
}

function hasInvalidAccountTypeRef(tables: BackupTableRows): boolean {
  for (const row of tables.account_types ?? []) {
    if (refId(row, 'name') == null) return true;
  }
  const typeNames = collectIds(tables.account_types, 'name');
  for (const row of tables.accounts ?? []) {
    const type = refId(row, 'type');
    if (type != null && !typeNames.has(type)) return true;
  }
  return false;
}

function hasForeignUserRow(
  tables: BackupTableRows,
  backupUserId: string,
): boolean {
  for (const table of BACKUP_TABLE_KEYS) {
    if (!TABLE_COLUMNS[table].includes('user_id')) continue;
    for (const row of tables[table] ?? []) {
      if (row.user_id !== backupUserId) return true;
    }
  }
  return false;
}

function hasSelfLinkedTransaction(tables: BackupTableRows): boolean {
  for (const row of tables.transactions ?? []) {
    const id = refId(row, 'id');
    const linked = refId(row, 'linked_transaction_id');
    if (id != null && linked != null && id === linked) return true;
  }
  return false;
}

function attachmentIdProblem(tables: BackupTableRows): string | null {
  const seen = new Set<string>();
  for (const table of ATTACHMENT_TABLES) {
    for (const row of tables[table] ?? []) {
      const raw = row.id;
      if (
        typeof raw !== 'string' ||
        raw.length === 0 ||
        raw !== raw.trim() ||
        !isSafeAttachmentId(raw)
      ) {
        return RESTORE_UNSAFE_ATTACHMENT_MESSAGE;
      }
      if (seen.has(raw)) return RESTORE_DUPLICATE_ATTACHMENT_MESSAGE;
      seen.add(raw);
    }
  }
  return null;
}

/** First integrity problem, or null if the file can be inserted. */
export function findBackupIntegrityProblem(
  tables: BackupTableRows,
): string | null {
  const backupUserId = resolveBackupUserId(tables);
  if (!backupUserId) {
    return RESTORE_MISSING_PROFILE_MESSAGE;
  }

  const accountIds = collectIds(tables.accounts);
  const categoryIds = collectIds(tables.categories);
  const subcategoryIds = collectIds(tables.subcategories);
  const paymentModeIds = collectIds(tables.payment_modes);
  const payeeIds = collectIds(tables.payees);
  const tagIds = collectIds(tables.tags);
  const recurringIds = collectIds(tables.recurring_templates);
  const transactionIds = collectIds(tables.transactions);
  const noteIds = collectIds(tables.account_notes);
  const budgetIds = collectIds(tables.budgets);
  const billTrackerIds = collectIds(tables.bill_trackers);
  const billTrackerCycleIds = collectIds(tables.bill_tracker_cycles);
  const billTrackerNoteIds = collectIds(tables.bill_tracker_notes);
  const cashbackCapRuleIds = collectIds(tables.cashback_cap_rules);

  const orphaned =
    hasMissingRef(tables.categories, 'account_id', accountIds) ||
    hasMissingRef(tables.subcategories, 'category_id', categoryIds) ||
    hasMissingRef(tables.subcategories, 'account_id', accountIds) ||
    hasMissingRef(tables.payment_modes, 'account_id', accountIds) ||
    hasMissingRef(tables.tags, 'account_id', accountIds) ||
    hasMissingRef(tables.payees, 'account_id', accountIds) ||
    hasMissingRef(tables.cashback_rates, 'account_id', accountIds) ||
    hasMissingRef(tables.recurring_templates, 'outflow_account_id', accountIds) ||
    hasMissingRef(tables.recurring_templates, 'inflow_account_id', accountIds) ||
    hasMissingRef(tables.recurring_templates, 'category_id', categoryIds) ||
    hasMissingRef(tables.recurring_templates, 'subcategory_id', subcategoryIds) ||
    hasMissingRef(tables.recurring_templates, 'payment_mode_id', paymentModeIds) ||
    hasMissingRef(tables.recurring_templates, 'payee_id', payeeIds) ||
    hasMissingRef(tables.transactions, 'outflow_account_id', accountIds) ||
    hasMissingRef(tables.transactions, 'inflow_account_id', accountIds) ||
    hasMissingRef(tables.transactions, 'category_id', categoryIds) ||
    hasMissingRef(tables.transactions, 'subcategory_id', subcategoryIds) ||
    hasMissingRef(tables.transactions, 'payment_mode_id', paymentModeIds) ||
    hasMissingRef(tables.transactions, 'payee_id', payeeIds) ||
    hasMissingRef(tables.transactions, 'linked_transaction_id', transactionIds) ||
    hasMissingRef(tables.transactions, 'recurring_template_id', recurringIds) ||
    hasMissingRef(tables.recurring_template_tags, 'template_id', recurringIds) ||
    hasMissingRef(tables.recurring_template_tags, 'tag_id', tagIds) ||
    hasMissingRef(tables.budgets, 'category_id', categoryIds) ||
    hasMissingRef(tables.budgets, 'subcategory_id', subcategoryIds) ||
    hasMissingRef(tables.budgets, 'parent_budget_id', budgetIds) ||
    hasMissingRef(tables.sms_mappings, 'category_id', categoryIds) ||
    hasMissingRef(tables.sms_mappings, 'subcategory_id', subcategoryIds) ||
    hasMissingRef(tables.sms_mappings, 'payee_id', payeeIds) ||
    hasMissingRef(tables.payee_aliases, 'payee_id', payeeIds) ||
    hasMissingRef(tables.transaction_tags, 'transaction_id', transactionIds) ||
    hasMissingRef(tables.transaction_tags, 'tag_id', tagIds) ||
    hasMissingRef(tables.transaction_attachments, 'transaction_id', transactionIds) ||
    hasMissingRef(tables.account_notes, 'account_id', accountIds) ||
    hasMissingRef(tables.bank_check_days, 'account_id', accountIds) ||
    hasMissingRef(tables.account_note_attachments, 'account_note_id', noteIds) ||
    hasMissingRef(tables.bill_tracker_cycles, 'tracker_id', billTrackerIds) ||
    hasMissingRef(tables.bill_tracker_payments, 'cycle_id', billTrackerCycleIds) ||
    hasMissingRef(tables.bill_tracker_notes, 'tracker_id', billTrackerIds) ||
    hasMissingRef(
      tables.bill_tracker_note_attachments,
      'bill_tracker_note_id',
      billTrackerNoteIds,
    ) ||
    hasMissingRef(tables.sms_account_keywords, 'account_id', accountIds) ||
    hasMissingRef(
      tables.sms_fingerprint_state,
      'transaction_id',
      transactionIds,
    ) ||
    hasMissingRef(tables.cashback_cap_rules, 'account_id', accountIds) ||
    hasMissingRef(tables.cashback_cap_rule_rates, 'rule_id', cashbackCapRuleIds) ||
    hasMissingRef(
      tables.cashback_cap_period_overrides,
      'rule_id',
      cashbackCapRuleIds,
    );

  if (orphaned || hasSelfLinkedTransaction(tables)) {
    return RESTORE_ORPHAN_MESSAGE;
  }
  if (hasInvalidAccountTypeRef(tables)) return RESTORE_ACCOUNT_TYPE_MESSAGE;
  if (hasForeignUserRow(tables, backupUserId)) {
    return RESTORE_FOREIGN_USER_MESSAGE;
  }

  return attachmentIdProblem(tables);
}

export function assertBackupReferentialIntegrity(
  tables: BackupTableRows,
): void {
  const problem = findBackupIntegrityProblem(tables);
  if (problem) throw new Error(problem);
}
