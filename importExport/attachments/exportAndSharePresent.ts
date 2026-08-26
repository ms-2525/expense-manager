/**
 * Shared attachments-zip export + share.
 * Create-backup offer and Attachments Backup must both call this — do not fork.
 */

import * as Sharing from 'expo-sharing';

import { listAllBillTrackerNoteAttachments } from '@/features/billTracker';
import {
  absoluteAttachmentUri,
  attachmentBytesExist,
  listAllAccountNoteAttachments,
  listAllAttachments,
  type AppDatabase,
} from '@/storage/local';

import {
  attachmentsZipCacheUri,
  exportAttachmentsZip,
  type AttachmentsZipExportEntry,
} from './exportZip';

export type ExportAndSharePresentResult =
  | { status: 'empty' }
  | { status: 'saved' }
  | { status: 'shared' };

type PresentAttachmentRow = {
  id: string;
  originalFilename: string;
  contentType: string | null;
  byteSize: number;
  storageKey: string;
};

export async function listPresentAttachmentExportEntries(
  db: AppDatabase,
  userId: string,
): Promise<AttachmentsZipExportEntry[]> {
  const [txnRows, noteRows, trackerNoteRows] = await Promise.all([
    listAllAttachments(db, userId),
    listAllAccountNoteAttachments(db, userId),
    listAllBillTrackerNoteAttachments(db, userId),
  ]);
  const entries: AttachmentsZipExportEntry[] = [];
  for (const row of [
    ...txnRows,
    ...noteRows,
    ...trackerNoteRows,
  ] as PresentAttachmentRow[]) {
    if (!(await attachmentBytesExist(row.storageKey))) continue;
    entries.push({
      attachmentId: row.id,
      originalFilename: row.originalFilename,
      contentType: row.contentType,
      byteSize: row.byteSize,
      fileUri: absoluteAttachmentUri(row.storageKey),
    });
  }
  return entries;
}

export async function countPresentAttachmentFiles(
  db: AppDatabase,
  userId: string,
): Promise<number> {
  const entries = await listPresentAttachmentExportEntries(db, userId);
  return entries.length;
}

export async function exportAndSharePresentAttachments(
  db: AppDatabase,
  userId: string,
): Promise<ExportAndSharePresentResult> {
  const entries = await listPresentAttachmentExportEntries(db, userId);
  if (entries.length === 0) return { status: 'empty' };

  const destUri = attachmentsZipCacheUri(
    `attachments_backup_${Date.now()}.zip`,
  );
  await exportAttachmentsZip(entries, destUri);

  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) return { status: 'saved' };

  await Sharing.shareAsync(destUri, {
    mimeType: 'application/zip',
    dialogTitle: 'Backup attachments',
  });
  return { status: 'shared' };
}
