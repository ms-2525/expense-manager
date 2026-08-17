/**
 * Shared attachments-zip pick + rematch import.
 * Restore offer and Attachments Restore must both call this — do not fork.
 */

import * as DocumentPicker from 'expo-document-picker';

import {
  attachmentBytesExist,
  listAllAccountNoteAttachments,
  listAllAttachments,
  openAppDatabase,
  relativeStorageKey,
} from '@/storage/local';

import {
  importAttachmentsZip,
  planAttachmentsZipImport,
  type AttachmentsZipImportResult,
} from './importZip';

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
    type: 'application/zip',
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (picked.canceled || !picked.assets?.[0]) {
    return { status: 'cancelled' };
  }

  const db = await openAppDatabase();
  const [txnExisting, noteExisting] = await Promise.all([
    listAllAttachments(db, userId),
    listAllAccountNoteAttachments(db, userId),
  ]);
  const existingIds = new Set([
    ...txnExisting.map((r) => r.id),
    ...noteExisting.map((r) => r.id),
  ]);
  const zipUri = picked.assets[0].uri;
  const plan = await planAttachmentsZipImport(zipUri, existingIds);
  if (plan.outcome === 'reject_all') {
    throw new Error(
      'No matching attachment records found. Nothing was restored.',
    );
  }

  const proceed = await options.confirmImport(plan.matchedIds.length);
  if (!proceed) return { status: 'cancelled' };

  let overwriteCount = 0;
  for (const id of plan.matchedIds) {
    if (await attachmentBytesExist(relativeStorageKey(id))) {
      overwriteCount += 1;
    }
  }
  if (overwriteCount > 0 && options.confirmOverwrite) {
    const ok = await options.confirmOverwrite(overwriteCount);
    if (!ok) return { status: 'cancelled' };
  }

  const result = await importAttachmentsZip(zipUri, existingIds);
  return { status: 'imported', ...result };
}
