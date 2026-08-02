/**
 * Apply form attachment draft after the transaction row is saved.
 * Idempotent: safe to retry after a partial failure.
 */

import {
  activeDraftItems,
  type AttachmentDraftItem,
  type PlanTier,
} from '@/domain/attachments';

import {
  attachmentBytesExist,
  createAttachment,
  deleteAttachment,
  getAttachment,
} from './attachments';
import {
  discardTempAttachment,
  promoteTempAttachmentToPermanent,
} from './attachmentFiles';
import type { AppDatabase } from './dbWrite';

export async function commitAttachmentDraft(
  db: AppDatabase,
  userId: string,
  transactionId: string,
  draft: readonly AttachmentDraftItem[],
  planTier: PlanTier,
): Promise<void> {
  for (const item of draft) {
    if (item.origin === 'existing' && item.pendingRemove) {
      const stillThere = await getAttachment(db, userId, item.id);
      if (stillThere) {
        await deleteAttachment(db, userId, item.id, { planTier });
      }
    }
  }

  for (const item of activeDraftItems(draft)) {
    if (item.origin !== 'new') continue;

    const existing = await getAttachment(db, userId, item.id);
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
    await createAttachment(
      db,
      userId,
      {
        transactionId,
        originalFilename: item.originalFilename,
        contentType: item.contentType,
        byteSize: item.byteSize,
      },
      { planTier, id: item.id },
    );
  }
}

/** Drop uncommitted temp files (cancel / leave without save). */
export async function discardAttachmentDraftTemps(
  draft: readonly AttachmentDraftItem[],
): Promise<void> {
  for (const item of draft) {
    if (item.origin === 'new') {
      await discardTempAttachment(item.id);
    }
  }
}
