/**
 * Apply notes attachment draft after the tracker notes row is saved.
 */

import {
  type AttachmentDraftItem,
  type PlanTier,
} from '@/domain/attachments';
import {
  commitAttachmentDraftForParent,
  type AttachmentDraftParentOps,
} from '@/storage/local/commitAttachmentDraft';
import type { AppDatabase } from '@/storage/local/dbWrite';

import {
  createBillTrackerNoteAttachment,
  deleteBillTrackerNoteAttachment,
  getBillTrackerNoteAttachment,
  updateBillTrackerNoteAttachmentOriginalFilename,
} from './notes';

const ops: AttachmentDraftParentOps = {
  get: getBillTrackerNoteAttachment,
  delete: deleteBillTrackerNoteAttachment,
  updateFilename: async (db, userId, id, originalFilename) => {
    await updateBillTrackerNoteAttachmentOriginalFilename(
      db,
      userId,
      id,
      originalFilename,
    );
  },
  create: async (db, userId, noteId, item, opts) => {
    await createBillTrackerNoteAttachment(
      db,
      userId,
      {
        noteId,
        originalFilename: item.originalFilename,
        contentType: item.contentType,
        byteSize: item.byteSize,
      },
      opts,
    );
  },
};

export async function commitBillTrackerNoteAttachmentDraft(
  db: AppDatabase,
  userId: string,
  noteId: string,
  draft: readonly AttachmentDraftItem[],
  planTier: PlanTier,
): Promise<void> {
  await commitAttachmentDraftForParent(
    db,
    userId,
    noteId,
    draft,
    planTier,
    ops,
  );
}
