/**
 * Attachments zip manifest (v1) — Zod at the zip boundary.
 * Product match/reject lives in domain/attachments (planZipRestore).
 */

import { z } from 'zod';

import { isSafeAttachmentId } from '@/domain/attachments';

export const attachmentsZipFileEntrySchema = z.object({
  attachmentId: z.string().min(1),
  originalFilename: z.string().min(1),
  contentType: z.string(),
  byteSize: z.number().int().nonnegative(),
  relativePath: z.string().min(1),
});

export const attachmentsZipManifestV1Schema = z.object({
  formatVersion: z.literal(1),
  exportedAt: z.iso.datetime({ offset: true }),
  files: z.array(attachmentsZipFileEntrySchema),
});

export type AttachmentsZipFileEntry = z.infer<
  typeof attachmentsZipFileEntrySchema
>;
export type AttachmentsZipManifestV1 = z.infer<
  typeof attachmentsZipManifestV1Schema
>;

/** Path inside the zip for attachment bytes (`files/{attachmentId}`). */
export function zipRelativePathForAttachment(attachmentId: string): string {
  const id = attachmentId.trim();
  if (!isSafeAttachmentId(id)) {
    throw new Error('Invalid attachment id.');
  }
  return `files/${id}`;
}

export function parseAttachmentsZipManifest(
  data: unknown,
): AttachmentsZipManifestV1 {
  return attachmentsZipManifestV1Schema.parse(data);
}
