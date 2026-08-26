/**
 * Per-account notes pad + note attachments (ticket 19).
 * Bytes reuse the same on-disk layout as transaction attachments.
 */

import {
  canMutateAttachments,
  filePresence,
  validateAddAttachment,
  type FilePresence,
  type PlanTier,
} from '@/domain/attachments';
import { hasAccountNotesContent } from '@/domain/accountNotes';
import { z } from 'zod';

import {
  absoluteAttachmentUri,
  attachmentBytesExist,
  attachmentFilenameSchema,
  deleteAttachmentBytes,
  parsedAttachmentFilename,
  purgeAttachmentBytesByKeys,
  relativeStorageKey,
} from './attachments';
import type { AppDatabase } from './dbWrite';
import { runDbWrite, withDbTransaction } from './dbWrite';
import { newId, nowIso } from './ids';

export type AccountNote = {
  id: string;
  userId: string;
  accountId: string;
  body: string;
  createdAt: string;
  updatedAt: string;
};

export type AccountNoteAttachment = {
  id: string;
  userId: string;
  accountNoteId: string;
  originalFilename: string;
  contentType: string | null;
  byteSize: number;
  storageKey: string;
  createdAt: string;
  updatedAt: string;
};

export type AccountNoteAttachmentWithPresence = AccountNoteAttachment & {
  presence: FilePresence;
};

type NoteRow = {
  id: string;
  user_id: string;
  account_id: string;
  body: string;
  created_at: string;
  updated_at: string;
};

type NoteAttRow = {
  id: string;
  user_id: string;
  account_note_id: string;
  original_filename: string;
  content_type: string | null;
  byte_size: number;
  storage_key: string;
  created_at: string;
  updated_at: string;
};

function mapNote(row: NoteRow): AccountNote {
  return {
    id: row.id,
    userId: row.user_id,
    accountId: row.account_id,
    body: row.body,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapAtt(row: NoteAttRow): AccountNoteAttachment {
  return {
    id: row.id,
    userId: row.user_id,
    accountNoteId: row.account_note_id,
    originalFilename: row.original_filename,
    contentType: row.content_type,
    byteSize: row.byte_size,
    storageKey: row.storage_key,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function getAccountNote(
  db: AppDatabase,
  userId: string,
  accountId: string,
): Promise<AccountNote | null> {
  const row = await db.getFirstAsync<NoteRow>(
    `SELECT * FROM account_notes WHERE user_id = ? AND account_id = ?`,
    userId,
    accountId,
  );
  return row ? mapNote(row) : null;
}

export async function getAccountNoteById(
  db: AppDatabase,
  userId: string,
  noteId: string,
): Promise<AccountNote | null> {
  const row = await db.getFirstAsync<NoteRow>(
    `SELECT * FROM account_notes WHERE id = ? AND user_id = ?`,
    noteId,
    userId,
  );
  return row ? mapNote(row) : null;
}

/**
 * Account ids with real notes content (trimmed text and/or ≥1 attachment).
 * Whitespace-only empty pads stay outline / edit — matches hasAccountNotesContent.
 */
export async function listAccountIdsWithNotes(
  db: AppDatabase,
  userId: string,
): Promise<Set<string>> {
  const rows = await db.getAllAsync<{ account_id: string }>(
    `SELECT n.account_id AS account_id
     FROM account_notes n
     WHERE n.user_id = ?
       AND (
         LENGTH(TRIM(n.body)) > 0
         OR EXISTS (
           SELECT 1 FROM account_note_attachments a
           WHERE a.account_note_id = n.id AND a.user_id = n.user_id
         )
       )`,
    userId,
  );
  return new Set(rows.map((r) => r.account_id));
}

/**
 * Upsert note body for an account. Creates the row when missing.
 * Caller enforces canSaveAccountNotes before calling.
 */
export async function saveAccountNoteBody(
  db: AppDatabase,
  userId: string,
  accountId: string,
  body: string,
): Promise<AccountNote> {
  const existing = await getAccountNote(db, userId, accountId);
  const now = nowIso();

  if (existing) {
    await runDbWrite(async () => {
      await db.runAsync(
        `UPDATE account_notes SET body = ?, updated_at = ?
         WHERE id = ? AND user_id = ?`,
        body,
        now,
        existing.id,
        userId,
      );
    });
    const updated = await getAccountNote(db, userId, accountId);
    if (!updated) {
      throw new Error('Account note was not saved. Please try again.');
    }
    return updated;
  }

  const id = newId();
  await runDbWrite(async () => {
    await db.runAsync(
      `INSERT INTO account_notes (
        id, user_id, account_id, body, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?)`,
      id,
      userId,
      accountId,
      body,
      now,
      now,
    );
  });
  const created = await getAccountNote(db, userId, accountId);
  if (!created) {
    throw new Error('Account note was not saved. Please try again.');
  }
  return created;
}

export async function listAttachmentsForAccountNote(
  db: AppDatabase,
  userId: string,
  accountNoteId: string,
): Promise<AccountNoteAttachment[]> {
  const rows = await db.getAllAsync<NoteAttRow>(
    `SELECT * FROM account_note_attachments
     WHERE user_id = ? AND account_note_id = ?
     ORDER BY created_at ASC, id ASC`,
    userId,
    accountNoteId,
  );
  return rows.map(mapAtt);
}

/** True when the pad has trimmed text and/or attachments (empty row → false). */
export async function accountNoteHasContent(
  db: AppDatabase,
  userId: string,
  accountId: string,
): Promise<boolean> {
  const note = await getAccountNote(db, userId, accountId);
  if (!note) return false;
  const attachments = await listAttachmentsForAccountNote(
    db,
    userId,
    note.id,
  );
  return hasAccountNotesContent(note.body, attachments.length);
}

export async function listAllAccountNotes(
  db: AppDatabase,
  userId: string,
): Promise<AccountNote[]> {
  const rows = await db.getAllAsync<NoteRow>(
    `SELECT * FROM account_notes WHERE user_id = ?
     ORDER BY created_at ASC, id ASC`,
    userId,
  );
  return rows.map(mapNote);
}

export async function listAllAccountNoteAttachments(
  db: AppDatabase,
  userId: string,
): Promise<AccountNoteAttachment[]> {
  const rows = await db.getAllAsync<NoteAttRow>(
    `SELECT * FROM account_note_attachments
     WHERE user_id = ?
     ORDER BY created_at ASC, id ASC`,
    userId,
  );
  return rows.map(mapAtt);
}

export async function getAccountNoteAttachment(
  db: AppDatabase,
  userId: string,
  attachmentId: string,
): Promise<AccountNoteAttachment | null> {
  const row = await db.getFirstAsync<NoteAttRow>(
    `SELECT * FROM account_note_attachments WHERE id = ? AND user_id = ?`,
    attachmentId,
    userId,
  );
  return row ? mapAtt(row) : null;
}

export async function withAccountNoteAttachmentPresence(
  attachment: AccountNoteAttachment,
): Promise<AccountNoteAttachmentWithPresence> {
  const exists = await attachmentBytesExist(attachment.storageKey);
  return { ...attachment, presence: filePresence(exists) };
}

export const accountNoteAttachmentCreateInputSchema = z.object({
  accountNoteId: z.string().min(1),
  originalFilename: attachmentFilenameSchema,
  contentType: z.string().nullable(),
  byteSize: z.number().int().nonnegative(),
});

export type AccountNoteAttachmentCreateInput = z.infer<
  typeof accountNoteAttachmentCreateInputSchema
>;

export async function createAccountNoteAttachment(
  db: AppDatabase,
  userId: string,
  input: AccountNoteAttachmentCreateInput,
  opts?: { planTier?: PlanTier; id?: string },
): Promise<AccountNoteAttachment> {
  const parsed = accountNoteAttachmentCreateInputSchema.parse(input);
  const planTier = opts?.planTier ?? 'free';
  if (!canMutateAttachments(planTier)) {
    throw new Error('Subscribe to add or remove attachments.');
  }

  const note = await getAccountNoteById(db, userId, parsed.accountNoteId);
  if (!note) {
    throw new Error('Account note not found.');
  }

  const existing = await listAttachmentsForAccountNote(
    db,
    userId,
    parsed.accountNoteId,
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
      `INSERT INTO account_note_attachments (
        id, user_id, account_note_id, original_filename, content_type,
        byte_size, storage_key, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      userId,
      parsed.accountNoteId,
      parsed.originalFilename,
      parsed.contentType,
      parsed.byteSize,
      storageKey,
      now,
      now,
    );
  });

  const created = await getAccountNoteAttachment(db, userId, id);
  if (!created) {
    throw new Error('Attachment was not saved. Please try again.');
  }
  return created;
}

/**
 * Label-only rename. Disk path stays `attachments/{id}`; extension is kept.
 */
export async function updateAccountNoteAttachmentOriginalFilename(
  db: AppDatabase,
  userId: string,
  attachmentId: string,
  nextName: string,
): Promise<AccountNoteAttachment> {
  const existing = await getAccountNoteAttachment(db, userId, attachmentId);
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
      `UPDATE account_note_attachments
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

  const updated = await getAccountNoteAttachment(db, userId, attachmentId);
  if (!updated) {
    throw new Error('Attachment was not saved. Please try again.');
  }
  return updated;
}

export async function deleteAccountNoteAttachment(
  db: AppDatabase,
  userId: string,
  attachmentId: string,
  opts?: { planTier?: PlanTier },
): Promise<void> {
  const planTier = opts?.planTier ?? 'free';
  if (!canMutateAttachments(planTier)) {
    throw new Error('Subscribe to add or remove attachments.');
  }

  const existing = await getAccountNoteAttachment(db, userId, attachmentId);
  if (!existing) {
    throw new Error('Attachment not found.');
  }

  await runDbWrite(async () => {
    await withDbTransaction(db, async () => {
      const result = await db.runAsync(
        `DELETE FROM account_note_attachments WHERE id = ? AND user_id = ?`,
        attachmentId,
        userId,
      );
      if (result.changes === 0) {
        throw new Error('Attachment not found.');
      }
    });
  });

  await deleteAttachmentBytes(existing.storageKey);
}

export async function listAccountNoteAttachmentStorageKeysForAccount(
  db: AppDatabase,
  userId: string,
  accountId: string,
): Promise<string[]> {
  const rows = await db.getAllAsync<{ storage_key: string }>(
    `SELECT ana.storage_key AS storage_key
     FROM account_note_attachments ana
     INNER JOIN account_notes an ON an.id = ana.account_note_id
     WHERE an.user_id = ? AND an.account_id = ?`,
    userId,
    accountId,
  );
  return rows.map((r) => r.storage_key);
}

/**
 * Wipe note + attachments for an account (Delete on notes screen).
 * Lists keys → delete note row (CASCADE att rows) → purge bytes.
 */
export async function deleteAccountNoteForAccount(
  db: AppDatabase,
  userId: string,
  accountId: string,
): Promise<void> {
  const keys = await listAccountNoteAttachmentStorageKeysForAccount(
    db,
    userId,
    accountId,
  );

  await runDbWrite(async () => {
    await db.runAsync(
      `DELETE FROM account_notes WHERE user_id = ? AND account_id = ?`,
      userId,
      accountId,
    );
  });

  await purgeAttachmentBytesByKeys(keys);
}

/** Parent account for an All-attachments note row (label + open target). */
export type AccountNoteAttachmentLabel = {
  accountId: string;
  accountName: string;
};

/** Account-name labels + ids for All attachments index. */
export async function listAccountNoteAttachmentLabels(
  db: AppDatabase,
  userId: string,
): Promise<Map<string, AccountNoteAttachmentLabel>> {
  const rows = await db.getAllAsync<{
    attachment_id: string;
    account_id: string;
    account_name: string;
  }>(
    `SELECT ana.id AS attachment_id, a.id AS account_id, a.name AS account_name
     FROM account_note_attachments ana
     INNER JOIN account_notes an ON an.id = ana.account_note_id
     INNER JOIN accounts a ON a.id = an.account_id
     WHERE ana.user_id = ?`,
    userId,
  );
  const map = new Map<string, AccountNoteAttachmentLabel>();
  for (const row of rows) {
    map.set(row.attachment_id, {
      accountId: row.account_id,
      accountName: row.account_name,
    });
  }
  return map;
}

/** Absolute URI helper re-export for note attachment open paths. */
export { absoluteAttachmentUri };
