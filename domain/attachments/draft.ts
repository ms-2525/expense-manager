/**
 * Pure draft helpers for attachment form state (A02).
 * Persistence / pickers stay outside.
 */

import {
  validateAddAttachment,
  type AttachmentLimitError,
  type AttachmentSizeRow,
} from './limits';

export type AttachmentDraftOrigin = 'existing' | 'new';

export type AttachmentDraftItem = {
  id: string;
  originalFilename: string;
  contentType: string | null;
  byteSize: number;
  /** Preview / copy source URI (file:// or content://). */
  localUri: string;
  origin: AttachmentDraftOrigin;
  /** Edit: remove on Save. New items use remove-from-draft instead. */
  pendingRemove: boolean;
  /**
   * Disk bytes. false = linked record, file gone (books-only restore).
   * Omit or true = present. New picks omit the flag.
   */
  bytesPresent?: boolean;
};

/** Items that still count toward caps / will remain after Save. */
export function activeDraftItems(
  draft: readonly AttachmentDraftItem[],
): AttachmentDraftItem[] {
  return draft.filter((item) => !item.pendingRemove);
}

export function validateDraftAdd(
  draft: readonly AttachmentDraftItem[],
  candidate: AttachmentSizeRow,
): AttachmentLimitError | null {
  return validateAddAttachment(
    activeDraftItems(draft).map((item) => ({ byteSize: item.byteSize })),
    candidate,
  );
}

/** Fingerprint for unsaved-leave dirty checks. */
export function attachmentDraftFingerprint(
  draft: readonly AttachmentDraftItem[],
): string {
  return draft
    .map(
      (item) =>
        `${item.id}:${item.origin}:${item.pendingRemove ? '1' : '0'}:${item.byteSize}:${item.originalFilename}`,
    )
    .join('|');
}

export function renameDraftAttachment(
  draft: readonly AttachmentDraftItem[],
  id: string,
  originalFilename: string,
): AttachmentDraftItem[] {
  return draft.map((item) =>
    item.id === id ? { ...item, originalFilename } : item,
  );
}

/** Keep the open fullscreen item in sync with the draft (rename / remove). */
export function nextVisibleAttachmentDraft(
  draft: readonly AttachmentDraftItem[],
  viewerId: string | undefined,
): AttachmentDraftItem | null {
  if (!viewerId) return null;
  return (
    draft.find((item) => item.id === viewerId && !item.pendingRemove) ?? null
  );
}
