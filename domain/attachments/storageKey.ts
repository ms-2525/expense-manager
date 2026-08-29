/**
 * Disk key for attachment bytes: `attachments/{id}` under documentDirectory.
 * Ids must be path-safe so restore/zip cannot write outside that folder.
 */

export const ATTACHMENTS_DIR_NAME = 'attachments';

/** UUID and existing test ids: letters, digits, underscore, hyphen, dot. */
const SAFE_ATTACHMENT_ID = /^[A-Za-z0-9._-]+$/;

export function isSafeAttachmentId(id: string): boolean {
  const trimmed = id.trim();
  if (trimmed.length < 1 || trimmed.length > 128) return false;
  if (trimmed === '.' || trimmed === '..') return false;
  if (trimmed.includes('..')) return false;
  return SAFE_ATTACHMENT_ID.test(trimmed);
}

export function canonicalAttachmentStorageKey(attachmentId: string): string {
  const id = attachmentId.trim();
  if (!isSafeAttachmentId(id)) {
    throw new Error('Invalid attachment id.');
  }
  return `${ATTACHMENTS_DIR_NAME}/${id}`;
}
