/**
 * Referential checks for full restore. Pure — no SQLite.
 * Used before replace so a broken file never deletes the live ledger.
 */

import { isSafeAttachmentId } from '@/domain/attachments';

import { resolveBackupUserId } from './remap';
import type { BackupTableRows } from './types';

export const RESTORE_MISSING_PROFILE_MESSAGE = 'Backup is missing user_profile.';

export const RESTORE_ORPHAN_MESSAGE =
  'This backup has broken links (a transaction or note points to something that is not in the file). Your ledger was not changed.';

export const RESTORE_UNSAFE_ATTACHMENT_MESSAGE =
  'This backup has an invalid attachment path. Your ledger was not changed.';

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

function hasUnsafeAttachmentIds(
  rows: Record<string, unknown>[] | undefined,
): boolean {
  for (const row of rows ?? []) {
    const id = refId(row, 'id');
    if (id == null || !isSafeAttachmentId(id)) return true;
  }
  return false;
}

/** First integrity problem, or null if the file can be inserted. */
export function findBackupIntegrityProblem(
  tables: BackupTableRows,
): string | null {
  if (!resolveBackupUserId(tables)) {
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
    hasMissingRef(tables.transaction_tags, 'transaction_id', transactionIds) ||
    hasMissingRef(tables.transaction_tags, 'tag_id', tagIds) ||
    hasMissingRef(tables.transaction_attachments, 'transaction_id', transactionIds) ||
    hasMissingRef(tables.account_notes, 'account_id', accountIds) ||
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
    );

  if (orphaned) return RESTORE_ORPHAN_MESSAGE;

  const unsafeAttachments =
    hasUnsafeAttachmentIds(tables.transaction_attachments) ||
    hasUnsafeAttachmentIds(tables.account_note_attachments) ||
    hasUnsafeAttachmentIds(tables.bill_tracker_note_attachments);

  return unsafeAttachments ? RESTORE_UNSAFE_ATTACHMENT_MESSAGE : null;
}

/**
 * Autofill observations have TEXT ids, not SQLite FKs. Null stale refs
 * instead of refusing the whole backup.
 */
export function sanitizeAutofillObservationRefs(
  tables: BackupTableRows,
): void {
  const categoryIds = collectIds(tables.categories);
  const subcategoryIds = collectIds(tables.subcategories);
  const payeeIds = collectIds(tables.payees);
  const transactionIds = collectIds(tables.transactions);
  for (const row of tables.sms_autofill_observations ?? []) {
    const categoryId = refId(row, 'category_id');
    if (categoryId != null && !categoryIds.has(categoryId)) {
      row.category_id = null;
    }
    const subcategoryId = refId(row, 'subcategory_id');
    if (subcategoryId != null && !subcategoryIds.has(subcategoryId)) {
      row.subcategory_id = null;
    }
    const payeeId = refId(row, 'payee_id');
    if (payeeId != null && !payeeIds.has(payeeId)) {
      row.payee_id = null;
    }
    const transactionId = refId(row, 'transaction_id');
    if (transactionId != null && !transactionIds.has(transactionId)) {
      row.transaction_id = null;
    }
  }
}

export function assertBackupReferentialIntegrity(
  tables: BackupTableRows,
): void {
  const problem = findBackupIntegrityProblem(tables);
  if (problem) throw new Error(problem);
}
