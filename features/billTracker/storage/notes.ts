/**
 * One notes pad per bill tracker — same product rules as account notes.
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
  attachmentBytesExist,
  attachmentFilenameSchema,
  deleteAttachmentBytes,
  parsedAttachmentFilename,
  purgeAttachmentBytesByKeys,
  relativeStorageKey,
} from '@/storage/local/attachments';
import type { AppDatabase } from '@/storage/local/dbWrite';
import { runDbWrite, withDbTransaction } from '@/storage/local/dbWrite';
import { newId, nowIso } from '@/storage/local/ids';

export type BillTrackerNote = {
  id: string;
  userId: string;
  trackerId: string;
  body: string;
  createdAt: string;
  updatedAt: string;
};

export type BillTrackerNoteAttachment = {
  id: string;
  userId: string;
  noteId: string;
  originalFilename: string;
  contentType: string | null;
  byteSize: number;
  storageKey: string;
  createdAt: string;
  updatedAt: string;
};

export type BillTrackerNoteAttachmentWithPresence = BillTrackerNoteAttachment & {
  presence: FilePresence;
};

type NoteRow = {
  id: string;
  user_id: string;
  tracker_id: string;
  body: string;
  created_at: string;
  updated_at: string;
};

type AttRow = {
  id: string;
  user_id: string;
  bill_tracker_note_id: string;
  original_filename: string;
  content_type: string | null;
  byte_size: number;
  storage_key: string;
  created_at: string;
  updated_at: string;
};

function mapNote(row: NoteRow): BillTrackerNote {
  return {
    id: row.id,
    userId: row.user_id,
    trackerId: row.tracker_id,
    body: row.body,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapAtt(row: AttRow): BillTrackerNoteAttachment {
  return {
    id: row.id,
    userId: row.user_id,
    noteId: row.bill_tracker_note_id,
    originalFilename: row.original_filename,
    contentType: row.content_type,
    byteSize: row.byte_size,
    storageKey: row.storage_key,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function getBillTrackerNote(
  db: AppDatabase,
  userId: string,
  trackerId: string,
): Promise<BillTrackerNote | null> {
  const row = await db.getFirstAsync<NoteRow>(
    `SELECT * FROM bill_tracker_notes WHERE user_id = ? AND tracker_id = ?`,
    userId,
    trackerId,
  );
  return row ? mapNote(row) : null;
}

export async function getBillTrackerNoteById(
  db: AppDatabase,
  userId: string,
  noteId: string,
): Promise<BillTrackerNote | null> {
  const row = await db.getFirstAsync<NoteRow>(
    `SELECT * FROM bill_tracker_notes WHERE id = ? AND user_id = ?`,
    noteId,
    userId,
  );
  return row ? mapNote(row) : null;
}

export async function saveBillTrackerNoteBody(
  db: AppDatabase,
  userId: string,
  trackerId: string,
  body: string,
): Promise<BillTrackerNote> {
  const existing = await getBillTrackerNote(db, userId, trackerId);
  const now = nowIso();
  if (existing) {
    await runDbWrite(async () => {
      await db.runAsync(
        `UPDATE bill_tracker_notes SET body = ?, updated_at = ?
         WHERE id = ? AND user_id = ?`,
        body,
        now,
        existing.id,
        userId,
      );
    });
    const updated = await getBillTrackerNote(db, userId, trackerId);
    if (!updated) {
      throw new Error('Notes were not saved. Please try again.');
    }
    return updated;
  }
  const id = newId();
  await runDbWrite(async () => {
    await db.runAsync(
      `INSERT INTO bill_tracker_notes (
        id, user_id, tracker_id, body, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?)`,
      id,
      userId,
      trackerId,
      body,
      now,
      now,
    );
  });
  const created = await getBillTrackerNote(db, userId, trackerId);
  if (!created) {
    throw new Error('Notes were not saved. Please try again.');
  }
  return created;
}

export async function listAttachmentsForBillTrackerNote(
  db: AppDatabase,
  userId: string,
  noteId: string,
): Promise<BillTrackerNoteAttachment[]> {
  const rows = await db.getAllAsync<AttRow>(
    `SELECT * FROM bill_tracker_note_attachments
     WHERE user_id = ? AND bill_tracker_note_id = ?
     ORDER BY created_at ASC, id ASC`,
    userId,
    noteId,
  );
  return rows.map(mapAtt);
}

export async function billTrackerNoteHasContent(
  db: AppDatabase,
  userId: string,
  trackerId: string,
): Promise<boolean> {
  const note = await getBillTrackerNote(db, userId, trackerId);
  if (!note) return false;
  const attachments = await listAttachmentsForBillTrackerNote(
    db,
    userId,
    note.id,
  );
  return hasAccountNotesContent(note.body, attachments.length);
}

export async function listAllBillTrackerNotes(
  db: AppDatabase,
  userId: string,
): Promise<BillTrackerNote[]> {
  const rows = await db.getAllAsync<NoteRow>(
    `SELECT * FROM bill_tracker_notes WHERE user_id = ?
     ORDER BY created_at ASC, id ASC`,
    userId,
  );
  return rows.map(mapNote);
}

export async function listAllBillTrackerNoteAttachments(
  db: AppDatabase,
  userId: string,
): Promise<BillTrackerNoteAttachment[]> {
  const rows = await db.getAllAsync<AttRow>(
    `SELECT * FROM bill_tracker_note_attachments
     WHERE user_id = ?
     ORDER BY created_at ASC, id ASC`,
    userId,
  );
  return rows.map(mapAtt);
}

export async function getBillTrackerNoteAttachment(
  db: AppDatabase,
  userId: string,
  attachmentId: string,
): Promise<BillTrackerNoteAttachment | null> {
  const row = await db.getFirstAsync<AttRow>(
    `SELECT * FROM bill_tracker_note_attachments WHERE id = ? AND user_id = ?`,
    attachmentId,
    userId,
  );
  return row ? mapAtt(row) : null;
}

export const billTrackerNoteAttachmentCreateInputSchema = z.object({
  noteId: z.string().min(1),
  originalFilename: attachmentFilenameSchema,
  contentType: z.string().nullable(),
  byteSize: z.number().int().nonnegative(),
});

export async function createBillTrackerNoteAttachment(
  db: AppDatabase,
  userId: string,
  input: z.input<typeof billTrackerNoteAttachmentCreateInputSchema>,
  opts?: { planTier?: PlanTier; id?: string },
): Promise<BillTrackerNoteAttachment> {
  const parsed = billTrackerNoteAttachmentCreateInputSchema.parse(input);
  const planTier = opts?.planTier ?? 'free';
  if (!canMutateAttachments(planTier)) {
    throw new Error('Subscribe to add or remove attachments.');
  }
  const note = await getBillTrackerNoteById(db, userId, parsed.noteId);
  if (!note) {
    throw new Error('Notes not found.');
  }
  const existing = await listAttachmentsForBillTrackerNote(
    db,
    userId,
    parsed.noteId,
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
      `INSERT INTO bill_tracker_note_attachments (
        id, user_id, bill_tracker_note_id, original_filename, content_type,
        byte_size, storage_key, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      userId,
      parsed.noteId,
      parsed.originalFilename,
      parsed.contentType,
      parsed.byteSize,
      storageKey,
      now,
      now,
    );
  });
  const created = await getBillTrackerNoteAttachment(db, userId, id);
  if (!created) {
    throw new Error('Attachment was not saved. Please try again.');
  }
  return created;
}

export async function updateBillTrackerNoteAttachmentOriginalFilename(
  db: AppDatabase,
  userId: string,
  attachmentId: string,
  nextName: string,
): Promise<BillTrackerNoteAttachment> {
  const existing = await getBillTrackerNoteAttachment(db, userId, attachmentId);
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
      `UPDATE bill_tracker_note_attachments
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
  const updated = await getBillTrackerNoteAttachment(db, userId, attachmentId);
  if (!updated) {
    throw new Error('Attachment was not saved. Please try again.');
  }
  return updated;
}

export async function deleteBillTrackerNoteAttachment(
  db: AppDatabase,
  userId: string,
  attachmentId: string,
  opts?: { planTier?: PlanTier },
): Promise<void> {
  const planTier = opts?.planTier ?? 'free';
  if (!canMutateAttachments(planTier)) {
    throw new Error('Subscribe to add or remove attachments.');
  }
  const existing = await getBillTrackerNoteAttachment(db, userId, attachmentId);
  if (!existing) {
    throw new Error('Attachment not found.');
  }
  await runDbWrite(async () => {
    await withDbTransaction(db, async () => {
      const result = await db.runAsync(
        `DELETE FROM bill_tracker_note_attachments WHERE id = ? AND user_id = ?`,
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

export async function listBillTrackerNoteAttachmentStorageKeysForTracker(
  db: AppDatabase,
  userId: string,
  trackerId: string,
): Promise<string[]> {
  const rows = await db.getAllAsync<{ storage_key: string }>(
    `SELECT a.storage_key AS storage_key
     FROM bill_tracker_note_attachments a
     INNER JOIN bill_tracker_notes n ON n.id = a.bill_tracker_note_id
     WHERE n.user_id = ? AND n.tracker_id = ?`,
    userId,
    trackerId,
  );
  return rows.map((r) => r.storage_key);
}

export async function deleteBillTrackerNoteForTracker(
  db: AppDatabase,
  userId: string,
  trackerId: string,
): Promise<void> {
  const keys = await listBillTrackerNoteAttachmentStorageKeysForTracker(
    db,
    userId,
    trackerId,
  );
  await runDbWrite(async () => {
    await db.runAsync(
      `DELETE FROM bill_tracker_notes WHERE user_id = ? AND tracker_id = ?`,
      userId,
      trackerId,
    );
  });
  await purgeAttachmentBytesByKeys(keys);
}

export type BillTrackerNoteAttachmentLabel = {
  trackerId: string;
  trackerName: string;
};

export async function listBillTrackerNoteAttachmentLabels(
  db: AppDatabase,
  userId: string,
): Promise<Map<string, BillTrackerNoteAttachmentLabel>> {
  const rows = await db.getAllAsync<{
    attachment_id: string;
    tracker_id: string;
    tracker_name: string;
  }>(
    `SELECT a.id AS attachment_id, t.id AS tracker_id, t.name AS tracker_name
     FROM bill_tracker_note_attachments a
     INNER JOIN bill_tracker_notes n ON n.id = a.bill_tracker_note_id
     INNER JOIN bill_trackers t ON t.id = n.tracker_id
     WHERE a.user_id = ?`,
    userId,
  );
  const map = new Map<string, BillTrackerNoteAttachmentLabel>();
  for (const row of rows) {
    map.set(row.attachment_id, {
      trackerId: row.tracker_id,
      trackerName: row.tracker_name,
    });
  }
  return map;
}

export async function withBillTrackerNoteAttachmentPresence(
  attachment: BillTrackerNoteAttachment,
): Promise<BillTrackerNoteAttachmentWithPresence> {
  const exists = await attachmentBytesExist(attachment.storageKey);
  return { ...attachment, presence: filePresence(exists) };
}
