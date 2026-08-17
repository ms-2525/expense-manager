/**
 * Tiny offer rules so Create / Restore screens stay dumb.
 * Create: present **file bytes** on disk. Restore: attachment **records** in the backup.
 */

export function shouldOfferCreateAttachmentsZip(
  presentFileCount: number,
): boolean {
  return presentFileCount > 0;
}

export function shouldOfferRestoreAttachmentsZip(
  attachmentRecordCount: number,
): boolean {
  return attachmentRecordCount > 0;
}
