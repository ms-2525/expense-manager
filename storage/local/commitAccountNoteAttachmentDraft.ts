/**
 * Apply form attachment draft after the account note row is saved.
 */

import {
  type AttachmentDraftItem,
  type PlanTier,
} from '@/domain/attachments';

import {
  createAccountNoteAttachment,
  deleteAccountNoteAttachment,
  getAccountNoteAttachment,
} from './accountNotes';
import {
  commitAttachmentDraftForParent,
  type AttachmentDraftParentOps,
} from './commitAttachmentDraft';
import type { AppDatabase } from './dbWrite';

const accountNoteAttachmentOps: AttachmentDraftParentOps = {
  get: getAccountNoteAttachment,
  delete: deleteAccountNoteAttachment,
  create: async (db, userId, accountNoteId, item, opts) => {
    await createAccountNoteAttachment(
      db,
      userId,
      {
        accountNoteId,
        originalFilename: item.originalFilename,
        contentType: item.contentType,
        byteSize: item.byteSize,
      },
      opts,
    );
  },
};

export async function commitAccountNoteAttachmentDraft(
  db: AppDatabase,
  userId: string,
  accountNoteId: string,
  draft: readonly AttachmentDraftItem[],
  planTier: PlanTier,
): Promise<void> {
  await commitAttachmentDraftForParent(
    db,
    userId,
    accountNoteId,
    draft,
    planTier,
    accountNoteAttachmentOps,
  );
}
