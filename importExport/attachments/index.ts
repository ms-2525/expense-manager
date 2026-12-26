/**
 * Attachments zip backup / restore (ticket 06).
 * Thin zip I/O — domain owns match/reject via planZipRestore.
 */

export {
  attachmentsZipFileEntrySchema,
  attachmentsZipManifestV1Schema,
  parseAttachmentsZipManifest,
  zipRelativePathForAttachment,
  type AttachmentsZipFileEntry,
  type AttachmentsZipManifestV1,
} from './manifest';
export {
  attachmentsZipCacheUri,
  exportAttachmentsZip,
  type AttachmentsZipExportEntry,
} from './exportZip';
export {
  importAttachmentsZip,
  importLoadedAttachmentsZip,
  loadAttachmentsZipFromUri,
  planAttachmentsZipFromBase64,
  planAttachmentsZipImport,
  type AttachmentZipMatchRecord,
  type AttachmentsZipImportContext,
  type AttachmentsZipImportResult,
  type AttachmentsZipPlanResult,
} from './importZip';
export {
  shouldOfferCreateAttachmentsZip,
  shouldOfferRestoreAttachmentsZip,
} from './zipOffer';
export {
  pickAndImportAttachmentsZip,
  type PickAndImportAttachmentsResult,
} from './pickAndImport';
export {
  countPresentAttachmentFiles,
  exportAndSharePresentAttachments,
  filterPresentAttachmentExportEntries,
  listAttachmentExportEntries,
  listPresentAttachmentExportEntries,
  type ExportAndSharePresentResult,
} from './exportAndSharePresent';
