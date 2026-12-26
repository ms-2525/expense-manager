/**
 * Attachments zip manifest (v1) — Zod at the zip boundary.
 * Product match/reject lives in domain/attachments (planZipRestore).
 */

import { z } from 'zod';

import {
  isSafeAttachmentId,
  normalizeAttachmentMatchId,
  uniqueShareHandoffFilename,
} from '@/domain/attachments';

function manifestPathKey(path: string): string {
  return path.trim().replace(/\\/g, '/').replace(/^\.\//, '').toLowerCase();
}

const nonBlankString = (label: string) =>
  z.string().min(1).refine((value) => value.trim().length > 0, {
    message: `${label} must not be blank.`,
  });

function manifestRelativePathIsSafe(path: string): boolean {
  const norm = path.trim().replace(/\\/g, '/').replace(/^\.\//, '');
  if (!norm || norm.startsWith('/')) return false;
  return !norm.split('/').some((segment) => segment === '..');
}

export const attachmentsZipFileEntrySchema = z.object({
  attachmentId: nonBlankString('attachmentId'),
  originalFilename: nonBlankString('originalFilename'),
  contentType: z.string(),
  byteSize: z.number().int().nonnegative(),
  relativePath: nonBlankString('relativePath').refine(
    manifestRelativePathIsSafe,
    { message: 'relativePath must stay inside the archive.' },
  ),
});

export const attachmentsZipManifestV1Schema = z
  .object({
    formatVersion: z.literal(1),
    exportedAt: z.iso.datetime({ offset: true }),
    files: z.array(attachmentsZipFileEntrySchema),
  })
  .superRefine((manifest, ctx) => {
    const ids = new Set<string>();
    const paths = new Set<string>();
    manifest.files.forEach((file, index) => {
      const id = normalizeAttachmentMatchId(file.attachmentId).toLowerCase();
      if (ids.has(id)) {
        ctx.addIssue({
          code: 'custom',
          path: ['files', index, 'attachmentId'],
          message: 'Duplicate attachmentId in manifest.',
        });
      } else {
        ids.add(id);
      }
      const pathKey = manifestPathKey(file.relativePath);
      if (paths.has(pathKey)) {
        ctx.addIssue({
          code: 'custom',
          path: ['files', index, 'relativePath'],
          message: 'Duplicate relativePath in manifest.',
        });
      } else {
        paths.add(pathKey);
      }
    });
  });

export type AttachmentsZipFileEntry = z.infer<
  typeof attachmentsZipFileEntrySchema
>;
export type AttachmentsZipManifestV1 = z.infer<
  typeof attachmentsZipManifestV1Schema
>;

/**
 * Path inside the zip for attachment bytes.
 * New backups: `files/{original name.ext}` (Share/Open sanitizing, unique in
 * this zip). Older backups used `files/{attachmentId}` with no extension —
 * restore still finds those.
 */
export function zipRelativePathForAttachment(
  attachmentId: string,
  originalFilename?: string,
  takenLower?: Set<string>,
): string {
  const id = attachmentId.trim();
  if (!isSafeAttachmentId(id)) {
    throw new Error('Invalid attachment id.');
  }
  if (originalFilename == null || originalFilename.trim() === '') {
    const taken = takenLower ?? new Set<string>();
    const filename = uniqueShareHandoffFilename(id, taken);
    taken.add(filename.toLowerCase());
    return `files/${filename}`;
  }
  const taken = takenLower ?? new Set<string>();
  const filename = uniqueShareHandoffFilename(originalFilename, taken);
  taken.add(filename.toLowerCase());
  return `files/${filename}`;
}

export function parseAttachmentsZipManifest(
  data: unknown,
): AttachmentsZipManifestV1 {
  return attachmentsZipManifestV1Schema.parse(data);
}
