/**
 * Apply form attachment draft after the account note row is saved.
 */

import {
  activeDraftItems,
  type AttachmentDraftItem,
  type PlanTier,
} from '@/domain/attachments';

import {
  attachmentBytesExist,
} from './attachments';
import {
  createAccountNoteAttachment,
  deleteAccountNoteAttachment,
  getAccountNoteAttachment,
} from './accountNotes';
import {
  discardTempAttachment,
  promoteTempAttachmentToPermanent,
} from './attachmentFiles';
import type { AppDatabase } from './dbWrite';

export async function commitAccountNoteAttachmentDraft(
  db: AppDatabase,
  userId: string,
  accountNoteId: string,
  draft: readonly AttachmentDraftItem[],
  planTier: PlanTier,
): Promise<void> {
  for (const item of draft) {
    if (item.origin === 'existing' && item.pendingRemove) {
      const stillThere = await getAccountNoteAttachment(db, userId, item.id);
      if (stillThere) {
        await deleteAccountNoteAttachment(db, userId, item.id, { planTier });
      }
    }
  }

  for (const item of activeDraftItems(draft)) {
    if (item.origin !== 'new') continue;

    const existing = await getAccountNoteAttachment(db, userId, item.id);
    if (existing) {
      const present = await attachmentBytesExist(existing.storageKey);
      if (!present) {
        await promoteTempAttachmentToPermanent(item.id);
      } else {
        await discardTempAttachment(item.id);
      }
      continue;
    }

    await promoteTempAttachmentToPermanent(item.id);
    await createAccountNoteAttachment(
      db,
      userId,
      {
        accountNoteId,
        originalFilename: item.originalFilename,
        contentType: item.contentType,
        byteSize: item.byteSize,
      },
      { planTier, id: item.id },
    );
  }
}
