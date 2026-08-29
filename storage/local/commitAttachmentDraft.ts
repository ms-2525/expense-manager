/**
 * Apply form attachment draft after the parent row is saved.
 * Idempotent: safe to retry after a partial failure.
 */

import {
  activeDraftItems,
  type AttachmentDraftItem,
  type PlanTier,
} from '@/domain/attachments';

import {
  absoluteAttachmentUri,
  attachmentBytesExist,
  createAttachment,
  deleteAttachment,
  getAttachment,
  updateAttachmentOriginalFilename,
} from './attachments';
import {
  discardTempAttachment,
  getLocalFileByteSize,
  promoteTempAttachmentToPermanent,
} from './attachmentFiles';
import type { AppDatabase } from './dbWrite';

/** Parent-specific CRUD; shared promote/delete loop lives in commitAttachmentDraftForParent. */
export type AttachmentDraftParentOps = {
  get: (
    db: AppDatabase,
    userId: string,
    id: string,
  ) => Promise<{ storageKey: string; originalFilename: string } | null>;
  delete: (
    db: AppDatabase,
    userId: string,
    id: string,
    opts: { planTier: PlanTier },
  ) => Promise<void>;
  create: (
    db: AppDatabase,
    userId: string,
    parentId: string,
    item: AttachmentDraftItem,
    opts: { planTier: PlanTier; id: string },
  ) => Promise<void>;
  updateFilename: (
    db: AppDatabase,
    userId: string,
    id: string,
    originalFilename: string,
  ) => Promise<void>;
};

export async function commitAttachmentDraftForParent(
  db: AppDatabase,
  userId: string,
  parentId: string,
  draft: readonly AttachmentDraftItem[],
  planTier: PlanTier,
  ops: AttachmentDraftParentOps,
): Promise<void> {
  for (const item of draft) {
    if (item.origin === 'existing' && item.pendingRemove) {
      const stillThere = await ops.get(db, userId, item.id);
      if (stillThere) {
        await ops.delete(db, userId, item.id, { planTier });
      }
    }
  }

  for (const item of activeDraftItems(draft)) {
    if (item.origin !== 'existing') continue;
    const existing = await ops.get(db, userId, item.id);
    if (!existing) continue;
    if (existing.originalFilename === item.originalFilename) continue;
    await ops.updateFilename(db, userId, item.id, item.originalFilename);
  }

  for (const item of activeDraftItems(draft)) {
    if (item.origin !== 'new') continue;

    const existing = await ops.get(db, userId, item.id);
    if (existing) {
      const present = await attachmentBytesExist(existing.storageKey);
      let sizeOk = false;
      if (present) {
        try {
          const size = await getLocalFileByteSize(
            absoluteAttachmentUri(existing.storageKey),
          );
          sizeOk = size === item.byteSize;
        } catch {
          sizeOk = false;
        }
      }
      if (present && sizeOk) {
        await discardTempAttachment(item.id);
        continue;
      }
      await promoteTempAttachmentToPermanent(item.id, {
        expectedByteSize: item.byteSize,
      });
      continue;
    }

    await ops.create(db, userId, parentId, item, {
      planTier,
      id: item.id,
    });
    try {
      await promoteTempAttachmentToPermanent(item.id, {
        expectedByteSize: item.byteSize,
      });
    } catch (error) {
      // Row exists as missing (grey) so the user can re-attach. Do not
      // leave a permanent file without a row.
      throw error;
    }
  }
}

const transactionAttachmentOps: AttachmentDraftParentOps = {
  get: getAttachment,
  delete: deleteAttachment,
  updateFilename: async (db, userId, id, originalFilename) => {
    await updateAttachmentOriginalFilename(db, userId, id, originalFilename);
  },
  create: async (db, userId, transactionId, item, opts) => {
    await createAttachment(
      db,
      userId,
      {
        transactionId,
        originalFilename: item.originalFilename,
        contentType: item.contentType,
        byteSize: item.byteSize,
      },
      opts,
    );
  },
};

export async function commitAttachmentDraft(
  db: AppDatabase,
  userId: string,
  transactionId: string,
  draft: readonly AttachmentDraftItem[],
  planTier: PlanTier,
): Promise<void> {
  await commitAttachmentDraftForParent(
    db,
    userId,
    transactionId,
    draft,
    planTier,
    transactionAttachmentOps,
  );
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
