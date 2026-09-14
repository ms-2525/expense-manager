/**
 * Transaction file attachments — pure product rules (PRD-attachments v1.3).
 * Persistence and filesystem live in storage/local; zip I/O calls planZipRestore.
 */

export {
  MAX_ATTACHMENTS_PER_TRANSACTION,
  MAX_BYTES_PER_FILE,
  MAX_BYTES_PER_TRANSACTION,
  MAX_ZIP_UNCOMPRESSED_BYTES,
  validateAddAttachment,
  zipMemberBytesAcceptable,
  zipRestoreUncompressedCap,
  type AttachmentLimitCode,
  type AttachmentLimitError,
  type AttachmentSizeRow,
  type ZipMemberByteReject,
} from './limits';
export {
  previewKindFrom,
  type PreviewKind,
} from './previewKind';
export {
  IMAGE_ZOOM_MAX_SCALE,
  IMAGE_ZOOM_MIN_SCALE,
  IMAGE_ZOOM_STEP,
  imageZoomCommand,
  imageZoomPercentLabel,
  nextImageZoomScale,
  type ImageZoomCommand,
} from './imageZoom';
export {
  applyAttachmentRename,
  filenameExtension,
  filenameStem,
  shareHandoffFilename,
  uniqueShareHandoffFilename,
  ATTACHMENT_STEM_MAX_LENGTH,
  type AttachmentRenameResult,
} from './filename';
export {
  ATTACHMENTS_DIR_NAME,
  canonicalAttachmentStorageKey,
  isSafeAttachmentId,
} from './storageKey';
export { formatAttachmentBytes } from './bytes';
export {
  attachmentIsMissing,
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
  normalizeAttachmentMatchId,
  zipMemberAttachmentId,
  planZipRestore,
  type ZipRestoreFileHint,
  type ZipRestoreMatch,
  type ZipRestorePlan,
  type ZipRestoreRecordHint,
} from './zipRestore';
export {
  activeDraftItems,
  attachmentDraftFingerprint,
  nextVisibleAttachmentDraft,
  renameDraftAttachment,
  validateDraftAdd,
  type AttachmentDraftItem,
  type AttachmentDraftOrigin,
} from './draft';
export {
  fullscreenChrome,
  MISSING_FILE_HINT,
  MISSING_FILE_LIST_LABEL,
  type AttachmentViewerContext,
  type FullscreenChrome,
} from './fullscreenChrome';
export {
  attachmentParentLabel,
  type AttachmentParentKind,
} from './parentLabel';
