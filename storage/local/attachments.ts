import * as FileSystem from 'expo-file-system/legacy';

import {
  applyAttachmentRename,
  ATTACHMENTS_DIR_NAME,
  canMutateAttachments,
  canonicalAttachmentStorageKey,
  filePresence,
  validateAddAttachment,
  type FilePresence,
  type PlanTier,
} from '@/domain/attachments';
import { z } from 'zod';

import type { AppDatabase } from './dbWrite';
import { runDbWrite, withDbTransaction } from './dbWrite';
import { newId, nowIso } from './ids';
import { invalidatePaintsForAttachmentChange } from './paintInvalidation';

/** Relative path under documentDirectory — never a cloud URL. */
export const ATTACHMENTS_DIR = ATTACHMENTS_DIR_NAME;

export function relativeStorageKey(attachmentId: string): string {
  return canonicalAttachmentStorageKey(attachmentId);
}

export function absoluteAttachmentUri(storageKey: string): string {
  const base = FileSystem.documentDirectory;
  if (!base) {
    throw new Error('No document directory available on this device.');
  }
  return `${base}${storageKey}`;
}

/** Account legs for paint invalidation after attachment create/delete. */
async function accountIdsForTransaction(
  db: AppDatabase,
  userId: string,
  transactionId: string,
): Promise<(string | null)[]> {
  const row = await db.getFirstAsync<{
    outflow_account_id: string | null;
    inflow_account_id: string | null;
  }>(
    `SELECT outflow_account_id, inflow_account_id
     FROM transactions WHERE id = ? AND user_id = ?`,
    transactionId,
    userId,
  );
  if (!row) return [];
  return [row.outflow_account_id, row.inflow_account_id];
}

export async function attachmentBytesExist(
  storageKey: string,
): Promise<boolean> {
  const info = await FileSystem.getInfoAsync(
    absoluteAttachmentUri(storageKey),
  );
  return info.exists === true && info.isDirectory !== true;
}

export async function deleteAttachmentBytes(
  storageKey: string,
): Promise<void> {
  await FileSystem.deleteAsync(absoluteAttachmentUri(storageKey), {
    idempotent: true,
  });
}

export async function ensureAttachmentsDirectory(): Promise<void> {
  const base = FileSystem.documentDirectory;
  if (!base) {
    throw new Error('No document directory available on this device.');
  }
  const dir = `${base}${ATTACHMENTS_DIR}`;
  const info = await FileSystem.getInfoAsync(dir);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
  }
}

export type TransactionAttachment = {
  id: string;
  userId: string;
  transactionId: string;
  originalFilename: string;
  contentType: string | null;
  byteSize: number;
  storageKey: string;
  createdAt: string;
  updatedAt: string;
};

export type TransactionAttachmentWithPresence = TransactionAttachment & {
  presence: FilePresence;
};

type AttachmentRow = {
  id: string;
  user_id: string;
  transaction_id: string;
  original_filename: string;
  content_type: string | null;
  byte_size: number;
  storage_key: string;
  created_at: string;
  updated_at: string;
};

function mapRow(row: AttachmentRow): TransactionAttachment {
  return {
    id: row.id,
    userId: row.user_id,
    transactionId: row.transaction_id,
    originalFilename: row.original_filename,
    contentType: row.content_type,
    byteSize: row.byte_size,
    storageKey: row.storage_key,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export const attachmentFilenameSchema = z.string().min(1);

/** Compose + Zod at the write boundary. Throws the user-facing rename error. */
export function parsedAttachmentFilename(
  currentFilename: string,
  nextName: string,
): string {
  const renamed = applyAttachmentRename(currentFilename, nextName);
  if (!renamed.ok) {
    throw new Error(renamed.message);
  }
  return attachmentFilenameSchema.parse(renamed.filename);
}

export const attachmentCreateInputSchema = z.object({
  transactionId: z.string().min(1),
  originalFilename: attachmentFilenameSchema,
  contentType: z.string().nullable(),
  byteSize: z.number().int().nonnegative(),
});

export type AttachmentCreateInput = z.infer<typeof attachmentCreateInputSchema>;

export async function listAttachmentsForTransaction(
  db: AppDatabase,
  userId: string,
  transactionId: string,
): Promise<TransactionAttachment[]> {
  const rows = await db.getAllAsync<AttachmentRow>(
    `SELECT * FROM transaction_attachments
     WHERE user_id = ? AND transaction_id = ?
     ORDER BY created_at ASC, id ASC`,
    userId,
    transactionId,
  );
  return rows.map(mapRow);
}

export async function listAllAttachments(
  db: AppDatabase,
  userId: string,
): Promise<TransactionAttachment[]> {
  const rows = await db.getAllAsync<AttachmentRow>(
    `SELECT * FROM transaction_attachments
     WHERE user_id = ?
     ORDER BY created_at ASC, id ASC`,
    userId,
  );
  return rows.map(mapRow);
}

export async function getAttachment(
  db: AppDatabase,
  userId: string,
  attachmentId: string,
): Promise<TransactionAttachment | null> {
  const row = await db.getFirstAsync<AttachmentRow>(
    `SELECT * FROM transaction_attachments WHERE id = ? AND user_id = ?`,
    attachmentId,
    userId,
  );
  return row ? mapRow(row) : null;
}

export async function withAttachmentPresence(
  attachment: TransactionAttachment,
): Promise<TransactionAttachmentWithPresence> {
  const exists = await attachmentBytesExist(attachment.storageKey);
  return { ...attachment, presence: filePresence(exists) };
}

/**
 * Insert attachment metadata for an id whose bytes were already written to
 * `relativeStorageKey(id)` (pass `opts.id` after writing, or let this create the id
 * and write bytes afterward using the returned `storageKey` — prefer write-after-id
 * with `opts.id` when copying from a temp file).
 * Enforces domain caps against existing rows for the transaction.
 * `planTier` defaults to `free` (fail-closed); pass `subscribed` to allow mutate.
 */
export async function createAttachment(
  db: AppDatabase,
  userId: string,
  input: AttachmentCreateInput,
  opts?: { planTier?: PlanTier; id?: string },
): Promise<TransactionAttachment> {
  const parsed = attachmentCreateInputSchema.parse(input);
  const planTier = opts?.planTier ?? 'free';
  if (!canMutateAttachments(planTier)) {
    throw new Error('Subscribe to add or remove attachments.');
  }

  const existing = await listAttachmentsForTransaction(
    db,
    userId,
    parsed.transactionId,
  );
  const limitError = validateAddAttachment(existing, {
    byteSize: parsed.byteSize,
  });
  if (limitError) {
    throw new Error(limitError.message);
  }

  const id = opts?.id ?? newId();
  const storageKey = relativeStorageKey(id);
  const now = nowIso();

  await runDbWrite(async () => {
    await db.runAsync(
      `INSERT INTO transaction_attachments (
        id, user_id, transaction_id, original_filename, content_type,
        byte_size, storage_key, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      userId,
      parsed.transactionId,
      parsed.originalFilename,
      parsed.contentType,
      parsed.byteSize,
      storageKey,
      now,
      now,
    );
  });

  const created = await getAttachment(db, userId, id);
  if (!created) {
    throw new Error('Attachment was not saved. Please try again.');
  }
  const accountIds = await accountIdsForTransaction(
    db,
    userId,
    parsed.transactionId,
  );
  invalidatePaintsForAttachmentChange(userId, accountIds);
  return created;
}

/**
 * Label-only rename. Disk path stays `attachments/{id}`; extension is kept.
 */
export async function updateAttachmentOriginalFilename(
  db: AppDatabase,
  userId: string,
  attachmentId: string,
  nextName: string,
): Promise<TransactionAttachment> {
  const existing = await getAttachment(db, userId, attachmentId);
  if (!existing) {
    throw new Error('Attachment not found.');
  }
  const filename = parsedAttachmentFilename(
    existing.originalFilename,
    nextName,
  );
  if (filename === existing.originalFilename) {
    return existing;
  }

  const now = nowIso();
  await runDbWrite(async () => {
    const result = await db.runAsync(
      `UPDATE transaction_attachments
       SET original_filename = ?, updated_at = ?
       WHERE id = ? AND user_id = ?`,
      filename,
      now,
      attachmentId,
      userId,
    );
    if (result.changes === 0) {
      throw new Error('Attachment not found.');
    }
  });

  const updated = await getAttachment(db, userId, attachmentId);
  if (!updated) {
    throw new Error('Attachment was not saved. Please try again.');
  }
  return updated;
}

export async function deleteAttachment(
  db: AppDatabase,
  userId: string,
  attachmentId: string,
  opts?: { planTier?: PlanTier },
): Promise<void> {
  const planTier = opts?.planTier ?? 'free';
  if (!canMutateAttachments(planTier)) {
    throw new Error('Subscribe to add or remove attachments.');
  }

  const existing = await getAttachment(db, userId, attachmentId);
  if (!existing) {
    throw new Error('Attachment not found.');
  }

  await runDbWrite(async () => {
    await withDbTransaction(db, async () => {
      const result = await db.runAsync(
        `DELETE FROM transaction_attachments WHERE id = ? AND user_id = ?`,
        attachmentId,
        userId,
      );
      if (result.changes === 0) {
        throw new Error('Attachment not found.');
      }
    });
  });

  await deleteAttachmentBytes(existing.storageKey);
  const accountIds = await accountIdsForTransaction(
    db,
    userId,
    existing.transactionId,
  );
  invalidatePaintsForAttachmentChange(userId, accountIds);
}

/**
 * Distinct transaction ids that have at least one attachment row.
 * Used by search filter “Has attachment” (both ends of the tri-state).
 */
/** Parent transaction for an All-attachments row (T-id + open target). */
export type TransactionAttachmentLabel = {
  transactionId: string;
  displayId: string;
};

/** Display-id labels + ids for All attachments index. */
export async function listTransactionAttachmentLabels(
  db: AppDatabase,
  userId: string,
): Promise<Map<string, TransactionAttachmentLabel>> {
  const rows = await db.getAllAsync<{
    attachment_id: string;
    transaction_id: string;
    display_id: string;
  }>(
    `SELECT ta.id AS attachment_id, t.id AS transaction_id, t.display_id AS display_id
     FROM transaction_attachments ta
     INNER JOIN transactions t ON t.id = ta.transaction_id AND t.user_id = ta.user_id
     WHERE ta.user_id = ?`,
    userId,
  );
  const map = new Map<string, TransactionAttachmentLabel>();
  for (const row of rows) {
    map.set(row.attachment_id, {
      transactionId: row.transaction_id,
      displayId: row.display_id,
    });
  }
  return map;
}

export async function listTransactionIdsWithAttachments(
  db: AppDatabase,
  userId: string,
): Promise<Set<string>> {
  const rows = await db.getAllAsync<{ transaction_id: string }>(
    `SELECT DISTINCT transaction_id
     FROM transaction_attachments
     WHERE user_id = ?`,
    userId,
  );
  return new Set(rows.map((r) => r.transaction_id));
}

/**
 * List storage keys for a transaction’s attachments (for delete-after-cascade).
 */
export async function listAttachmentStorageKeysForTransaction(
  db: AppDatabase,
  userId: string,
  transactionId: string,
): Promise<string[]> {
  const rows = await listAttachmentsForTransaction(db, userId, transactionId);
  return rows.map((r) => r.storageKey);
}

/**
 * Receipt keys for every transaction that touches this account (delete-after-cascade).
 */
export async function listAttachmentStorageKeysForAccountTransactions(
  db: AppDatabase,
  userId: string,
  accountId: string,
): Promise<string[]> {
  const rows = await db.getAllAsync<{ storage_key: string }>(
    `SELECT ta.storage_key AS storage_key
     FROM transaction_attachments ta
     INNER JOIN transactions t ON t.id = ta.transaction_id AND t.user_id = ta.user_id
     WHERE ta.user_id = ?
       AND (t.outflow_account_id = ? OR t.inflow_account_id = ?)`,
    userId,
    accountId,
    accountId,
  );
  return rows.map((r) => r.storage_key);
}

/**
 * Delete on-disk bytes for the given storage keys (best-effort, idempotent).
 * Prefer: list keys → delete transaction (CASCADE rows) → then purge bytes,
 * so a failed txn delete does not leave metadata without files.
 */
export async function purgeAttachmentBytesByKeys(
  storageKeys: readonly string[],
): Promise<void> {
  for (const key of storageKeys) {
    await deleteAttachmentBytes(key);
  }
}

/**
 * Delete on-disk bytes for every attachment on a transaction (while rows still exist).
 */
export async function purgeAttachmentBytesForTransaction(
  db: AppDatabase,
  userId: string,
  transactionId: string,
): Promise<void> {
  const keys = await listAttachmentStorageKeysForTransaction(
    db,
    userId,
    transactionId,
  );
  await purgeAttachmentBytesByKeys(keys);
}
