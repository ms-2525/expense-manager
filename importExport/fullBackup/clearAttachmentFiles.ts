/**
 * Clear on-disk attachment bytes after a successful SQLite restore (ticket 15).
 * Permanent files and abandoned `attachments/temp` drafts both go.
 */

import {
  clearAttachmentTempFiles,
  clearPermanentAttachmentFiles,
} from '@/storage/local/attachmentFiles';

export function fullBackupAttachmentWipeFailCopy(): string {
  return 'Note: old photos may still be on this phone (present, possibly stale). Ledger data is still restored. Restore the attachments zip to replace them.';
}

/**
 * Deletes permanent files and temp drafts under `attachments/` (idempotent).
 * Call **only after** commitRestore succeeds.
 */
export async function clearAttachmentFilesAfterRestore(): Promise<void> {
  await clearPermanentAttachmentFiles();
  await clearAttachmentTempFiles();
}
