/**
 * Copy a stored attachment to cache under its display name for Share / Open.
 * Do not write into `attachments/` or `attachments/temp` — those are stored bytes.
 */

import * as FileSystem from 'expo-file-system/legacy';

import { shareHandoffFilename } from '@/domain/attachments';

export type AttachmentShareHandoff = {
  id: string;
  localUri: string;
  originalFilename: string;
  contentType: string | null;
};

export async function copyAttachmentForSystemShare(
  item: AttachmentShareHandoff,
): Promise<string> {
  const base = FileSystem.cacheDirectory ?? FileSystem.documentDirectory;
  if (!base) {
    throw new Error('No writable directory available on this device.');
  }

  const folderId = shareHandoffFolderId(item.id);
  const name = shareHandoffFilename(item.originalFilename);
  const dir = `${base}attachment-share/${folderId}`;
  const dirInfo = await FileSystem.getInfoAsync(dir);
  if (!dirInfo.exists) {
    await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
  }

  const dest = `${dir}/${name}`;
  await FileSystem.deleteAsync(dest, { idempotent: true });
  await FileSystem.copyAsync({ from: item.localUri, to: dest });
  return dest;
}

function shareHandoffFolderId(attachmentId: string): string {
  const cleaned = attachmentId.replace(/[^A-Za-z0-9._-]/g, '');
  return cleaned.length > 0 ? cleaned : 'file';
}
