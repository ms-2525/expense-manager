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
  type AttachmentsZipImportResult,
} from './importZip';
