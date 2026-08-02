/**
 * Clear on-disk attachment bytes after a successful SQLite restore (ticket 15).
 */

import * as FileSystem from 'expo-file-system/legacy';

import { ATTACHMENTS_DIR } from '@/storage/local/attachments';

/**
 * Deletes `attachments/` under documentDirectory (idempotent).
 * Call **only after** commitRestore succeeds.
 */
export async function clearAttachmentFilesAfterRestore(): Promise<void> {
  const base = FileSystem.documentDirectory;
  if (!base) return;
  const dir = `${base}${ATTACHMENTS_DIR}`;
  await FileSystem.deleteAsync(dir, { idempotent: true });
}
