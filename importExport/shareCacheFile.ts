/**
 * Share a cache URI then delete it. Keep the file when share is unavailable
 * (that URI is what we told the user to copy).
 */

import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';

export async function shareCacheFileThenDelete(
  uri: string,
  options: {
    mimeType?: string;
    dialogTitle?: string;
    UTI?: string;
  },
): Promise<'shared' | 'saved'> {
  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) return 'saved';
  await Sharing.shareAsync(uri, options);
  await FileSystem.deleteAsync(uri, { idempotent: true });
  return 'shared';
}
