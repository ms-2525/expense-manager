/**
 * Transaction file attachments — pure product rules (PRD-attachments v1.3).
 * Persistence and filesystem live in storage/local; zip I/O calls planZipRestore.
 */

export {
  MAX_ATTACHMENTS_PER_TRANSACTION,
  MAX_BYTES_PER_FILE,
  MAX_BYTES_PER_TRANSACTION,
  validateAddAttachment,
  type AttachmentLimitCode,
  type AttachmentLimitError,
  type AttachmentSizeRow,
} from './limits';
export {
  previewKindFrom,
  type PreviewKind,
} from './previewKind';
export { filenameExtension } from './filename';
export {
  canMutateAttachments,
  filePresence,
  type FilePresence,
  type PlanTier,
} from './policy';
export {
  sortAttachments,
  type AttachmentSortKey,
  type SortableAttachment,
} from './sort';
export {
  attachmentAggregates,
  type AttachmentAggregateRow,
  type AttachmentAggregates,
} from './aggregates';
export {
  planZipRestore,
  type ZipRestorePlan,
} from './zipRestore';
export {
  activeDraftItems,
  attachmentDraftFingerprint,
  validateDraftAdd,
  type AttachmentDraftItem,
  type AttachmentDraftOrigin,
} from './draft';
export {
  fullscreenChrome,
  MISSING_FILE_HINT,
  type AttachmentViewerContext,
  type FullscreenChrome,
} from './fullscreenChrome';
export {
  attachmentParentLabel,
  type AttachmentParentKind,
} from './parentLabel';
