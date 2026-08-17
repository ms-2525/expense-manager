/**
 * Stored attachment rows → draft items + disk presence.
 * Shared by txn/note read strips and Edit draft load.
 */

import type { AttachmentDraftItem } from '@/domain/attachments';
import {
  absoluteAttachmentUri,
  attachmentBytesExist,
} from '@/storage/local';

export type AttachmentListItem = AttachmentDraftItem & {
  bytesPresent: boolean;
};

/** Minimal row shape for txn or account-note attachments. */
export type AttachmentListSourceRow = {
  id: string;
  originalFilename: string;
  contentType: string | null;
  byteSize: number;
  storageKey: string;
};

export async function toAttachmentDraftItems(
  rows: readonly AttachmentListSourceRow[],
): Promise<AttachmentListItem[]> {
  const out: AttachmentListItem[] = [];
  for (const row of rows) {
    const present = await attachmentBytesExist(row.storageKey);
    out.push({
      id: row.id,
      originalFilename: row.originalFilename,
      contentType: row.contentType,
      byteSize: row.byteSize,
      localUri: absoluteAttachmentUri(row.storageKey),
      origin: 'existing',
      pendingRemove: false,
      bytesPresent: present,
    });
  }
  return out;
}
