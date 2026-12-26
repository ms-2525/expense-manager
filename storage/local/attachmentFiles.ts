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
  opts?: { expectedByteSize?: number },
): Promise<string> {
  await ensureAttachmentsDirectory();
  const permanentKey = relativeStorageKey(attachmentId);
  const to = absoluteAttachmentUri(permanentKey);
  const permanentInfo = await FileSystem.getInfoAsync(to);
  if (permanentInfo.exists === true && permanentInfo.isDirectory !== true) {
    const size =
      'size' in permanentInfo && typeof permanentInfo.size === 'number'
        ? permanentInfo.size
        : undefined;
    const sizeOk =
      opts?.expectedByteSize == null || size === opts.expectedByteSize;
    if (sizeOk) {
      await discardTempAttachment(attachmentId);
      return permanentKey;
    }
  }

  const from = absoluteAttachmentUri(relativeTempStorageKey(attachmentId));
  const tempInfo = await FileSystem.getInfoAsync(from);
  if (!tempInfo.exists) {
    throw new Error('Temporary attachment file is missing.');
  }
  if (permanentInfo.exists === true) {
    await FileSystem.deleteAsync(to, { idempotent: true });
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

/**
 * Delete files under `attachments/` that are not in `keepStorageKeys`.
 * Skips `attachments/temp` (uncommitted drafts).
 */
export async function sweepOrphanAttachmentFiles(
  keepStorageKeys: ReadonlySet<string>,
): Promise<{ deleted: number }> {
  const base = FileSystem.documentDirectory;
  if (!base) return { deleted: 0 };
  const dir = `${base}${ATTACHMENTS_DIR}`;
  const info = await FileSystem.getInfoAsync(dir);
  if (!info.exists) return { deleted: 0 };

  const names = await FileSystem.readDirectoryAsync(dir);
  let deleted = 0;
  for (const name of names) {
    if (name === 'temp') continue;
    const key = `${ATTACHMENTS_DIR}/${name}`;
    if (keepStorageKeys.has(key)) continue;
    await FileSystem.deleteAsync(`${dir}/${name}`, { idempotent: true });
    deleted += 1;
  }
  return { deleted };
}

/** After restore / wipe: drop every permanent file, keep temp drafts. */
export async function clearPermanentAttachmentFiles(): Promise<void> {
  await sweepOrphanAttachmentFiles(new Set());
}

/** After full restore: drop abandoned temp drafts too (missing folder is ok). */
export async function clearAttachmentTempFiles(): Promise<void> {
  const base = FileSystem.documentDirectory;
  if (!base) return;
  const dir = `${base}${TEMP_DIR}`;
  const info = await FileSystem.getInfoAsync(dir);
  if (!info.exists) return;
  const names = await FileSystem.readDirectoryAsync(dir);
  for (const name of names) {
    await FileSystem.deleteAsync(`${dir}/${name}`, { idempotent: true });
  }
}
