/**
 * Shared attachments-zip export + share.
 * Create-backup offer and Attachments Backup must both call this — do not fork.
 */

import { shareCacheFileThenDelete } from '@/importExport/shareCacheFile';

import { listAllBillTrackerNoteAttachments } from '@/features/billTracker';
import {
  absoluteAttachmentUri,
  attachmentBytesExist,
  listAllAccountNoteAttachments,
  listAllAttachments,
  relativeStorageKey,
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

async function listAttachmentExportRows(
  db: AppDatabase,
  userId: string,
): Promise<PresentAttachmentRow[]> {
  const [txnRows, noteRows, trackerNoteRows] = await Promise.all([
    listAllAttachments(db, userId),
    listAllAccountNoteAttachments(db, userId),
    listAllBillTrackerNoteAttachments(db, userId),
  ]);
  return [...txnRows, ...noteRows, ...trackerNoteRows] as PresentAttachmentRow[];
}

/** All attachment records with their local file URIs (no filesystem stats). */
export async function listAttachmentExportEntries(
  db: AppDatabase,
  userId: string,
): Promise<AttachmentsZipExportEntry[]> {
  const rows = await listAttachmentExportRows(db, userId);
  return rows.map((row) => ({
    attachmentId: row.id,
    originalFilename: row.originalFilename,
    contentType: row.contentType,
    byteSize: row.byteSize,
    fileUri: absoluteAttachmentUri(row.storageKey),
    storageKey: row.storageKey,
  }));
}

/** Keep entries whose file bytes exist on disk. */
export async function filterPresentAttachmentExportEntries(
  entries: readonly AttachmentsZipExportEntry[],
): Promise<AttachmentsZipExportEntry[]> {
  const present: AttachmentsZipExportEntry[] = [];
  for (const entry of entries) {
    const key = entry.storageKey ?? relativeStorageKey(entry.attachmentId);
    if (await attachmentBytesExist(key)) present.push(entry);
  }
  return present;
}

export async function listPresentAttachmentExportEntries(
  db: AppDatabase,
  userId: string,
): Promise<AttachmentsZipExportEntry[]> {
  const entries = await listAttachmentExportEntries(db, userId);
  return filterPresentAttachmentExportEntries(entries);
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

  const share = await shareCacheFileThenDelete(destUri, {
    mimeType: 'application/zip',
    dialogTitle: 'Backup attachments',
  });
  return { status: share };
}
