/**
 * Shared attachments-zip pick + rematch import.
 * Restore offer and Attachments Restore must both call this — do not fork.
 */

import * as DocumentPicker from 'expo-document-picker';

import { listAllBillTrackerNoteAttachments } from '@/features/billTracker';
import {
  attachmentBytesExist,
  listAllAccountNoteAttachments,
  listAllAttachments,
  openAppDatabase,
  relativeStorageKey,
} from '@/storage/local';

import { attachmentsZipNoMatchMessage } from './attachmentsZipRestoreCopy';
import {
  importLoadedAttachmentsZip,
  loadAttachmentsZipFromUri,
  type AttachmentZipMatchRecord,
  type AttachmentsZipImportResult,
} from './importZip';

/** Android often stores shared zips as octet-stream / x-zip-compressed. */
const ATTACHMENTS_ZIP_PICKER_TYPES = [
  'application/zip',
  'application/x-zip-compressed',
  'application/octet-stream',
];

export type PickAndImportAttachmentsResult =
  | { status: 'cancelled' }
  | ({ status: 'imported' } & AttachmentsZipImportResult);

export type PickAndImportAttachmentsOptions = {
  /**
   * After pick + plan, before any write. Return false to skip import.
   * Required so Restore and the backup zip offer stay gated.
   */
  confirmImport: (matchedCount: number) => Promise<boolean>;
  /** Return false to skip the write. Called only when matched files already exist. */
  confirmOverwrite?: (overwriteCount: number) => Promise<boolean>;
};

export async function pickAndImportAttachmentsZip(
  userId: string,
  options: PickAndImportAttachmentsOptions,
): Promise<PickAndImportAttachmentsResult> {
  const picked = await DocumentPicker.getDocumentAsync({
    type: [...ATTACHMENTS_ZIP_PICKER_TYPES],
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (picked.canceled || !picked.assets?.[0]) {
    return { status: 'cancelled' };
  }

  const db = await openAppDatabase();
  const [txnExisting, noteExisting, trackerNoteExisting] = await Promise.all([
    listAllAttachments(db, userId),
    listAllAccountNoteAttachments(db, userId),
    listAllBillTrackerNoteAttachments(db, userId),
  ]);
  const existingRecords: AttachmentZipMatchRecord[] = [
    ...txnExisting,
    ...noteExisting,
    ...trackerNoteExisting,
  ].map((r) => ({
    id: r.id,
    originalFilename: r.originalFilename,
    byteSize: r.byteSize,
  }));
  const zipUri = picked.assets[0].uri;
  const loaded = await loadAttachmentsZipFromUri(zipUri, existingRecords);
  if (loaded.plan.outcome === 'reject_all') {
    throw new Error(
      attachmentsZipNoMatchMessage({
        zipFileCount: loaded.zipFileCount,
        recordCount: existingRecords.length,
      }),
    );
  }

  const proceed = await options.confirmImport(loaded.plan.matchedIds.length);
  if (!proceed) return { status: 'cancelled' };

  let overwriteCount = 0;
  for (const id of loaded.plan.matchedIds) {
    if (await attachmentBytesExist(relativeStorageKey(id))) {
      overwriteCount += 1;
    }
  }
  if (overwriteCount > 0 && options.confirmOverwrite) {
    const ok = await options.confirmOverwrite(overwriteCount);
    if (!ok) return { status: 'cancelled' };
  }

  const result = await importLoadedAttachmentsZip(loaded, existingRecords, {
    db,
    userId,
  });
  return { status: 'imported', ...result };
}
