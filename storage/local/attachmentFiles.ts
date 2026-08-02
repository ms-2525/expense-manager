import * as FileSystem from 'expo-file-system/legacy';

import {
  absoluteAttachmentUri,
  ATTACHMENTS_DIR,
  ensureAttachmentsDirectory,
  relativeStorageKey,
} from './attachments';
import { newId } from './ids';

const TEMP_DIR = `${ATTACHMENTS_DIR}/temp`;

export function relativeTempStorageKey(attachmentId: string): string {
  return `${TEMP_DIR}/${attachmentId}`;
}

export async function ensureAttachmentTempDirectory(): Promise<void> {
  await ensureAttachmentsDirectory();
  const base = FileSystem.documentDirectory;
  if (!base) {
    throw new Error('No document directory available on this device.');
  }
  const dir = `${base}${TEMP_DIR}`;
  const info = await FileSystem.getInfoAsync(dir);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
  }
}

export async function getLocalFileByteSize(uri: string): Promise<number> {
  const info = await FileSystem.getInfoAsync(uri);
  if (!info.exists || info.isDirectory) {
    throw new Error('Could not read the selected file.');
  }
  const size = 'size' in info ? info.size : undefined;
  if (typeof size !== 'number' || size < 0) {
    throw new Error('Could not determine file size.');
  }
  return size;
}

/** Copy any local URI into the attachments temp folder under a stable id. */
export async function copyUriToAttachmentTemp(
  sourceUri: string,
  attachmentId: string = newId(),
): Promise<{ id: string; storageKey: string; uri: string }> {
  await ensureAttachmentTempDirectory();
  const storageKey = relativeTempStorageKey(attachmentId);
  const dest = absoluteAttachmentUri(storageKey);
  await FileSystem.copyAsync({ from: sourceUri, to: dest });
  return { id: attachmentId, storageKey, uri: dest };
}

/** Promote temp bytes to permanent `attachments/{id}` path (idempotent). */
export async function promoteTempAttachmentToPermanent(
  attachmentId: string,
): Promise<string> {
  await ensureAttachmentsDirectory();
  const permanentKey = relativeStorageKey(attachmentId);
  const to = absoluteAttachmentUri(permanentKey);
  const permanentInfo = await FileSystem.getInfoAsync(to);
  if (permanentInfo.exists === true && permanentInfo.isDirectory !== true) {
    await discardTempAttachment(attachmentId);
    return permanentKey;
  }

  const from = absoluteAttachmentUri(relativeTempStorageKey(attachmentId));
  const tempInfo = await FileSystem.getInfoAsync(from);
  if (!tempInfo.exists) {
    throw new Error('Temporary attachment file is missing.');
  }
  await FileSystem.copyAsync({ from, to });
  await FileSystem.deleteAsync(from, { idempotent: true });
  return permanentKey;
}

export async function discardTempAttachment(attachmentId: string): Promise<void> {
  const key = relativeTempStorageKey(attachmentId);
  await FileSystem.deleteAsync(absoluteAttachmentUri(key), {
    idempotent: true,
  });
}

export async function discardTempAttachments(
  attachmentIds: readonly string[],
): Promise<void> {
  for (const id of attachmentIds) {
    await discardTempAttachment(id);
  }
}
