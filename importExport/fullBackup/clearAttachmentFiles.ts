/**
 * Clear on-disk attachment bytes after a successful SQLite restore (ticket 15).
 * Permanent files go; uncommitted `attachments/temp` drafts stay.
 */

import { clearPermanentAttachmentFiles } from '@/storage/local/attachmentFiles';

export function fullBackupAttachmentWipeFailCopy(): string {
  return 'Note: old photos may still be on this phone (present, possibly stale). Ledger data is still restored. Restore the attachments zip to replace them.';
}

/**
 * Deletes permanent files under `attachments/` (idempotent).
 * Call **only after** commitRestore succeeds.
 */
export async function clearAttachmentFilesAfterRestore(): Promise<void> {
  await clearPermanentAttachmentFiles();
}
