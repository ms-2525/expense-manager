/** Product caps — PRD/PRD-attachments.md v1.3 */

export const MAX_ATTACHMENTS_PER_TRANSACTION = 5;
export const MAX_BYTES_PER_FILE = 10 * 1024 * 1024;
export const MAX_BYTES_PER_TRANSACTION = 25 * 1024 * 1024;
/** Hard cap for one attachments-zip inflate (zip-bomb guard). */
export const MAX_ZIP_UNCOMPRESSED_BYTES = 200 * 1024 * 1024;

/**
 * Uncompressed restore cap: 200 MB, or 2× the manifest total, whichever is smaller.
 * A 0-byte manifest still uses the 200 MB ceiling so an empty zip can plan.
 */
export function zipRestoreUncompressedCap(summedManifestBytes: number): number {
  const doubled =
    Number.isFinite(summedManifestBytes) && summedManifestBytes > 0
      ? summedManifestBytes * 2
      : MAX_ZIP_UNCOMPRESSED_BYTES;
  return Math.min(MAX_ZIP_UNCOMPRESSED_BYTES, doubled);
}

export type ZipMemberByteReject = 'size_mismatch' | 'file_too_large' | 'zip_too_large';

/**
 * Fail-closed check after inflating one zip member, before any disk write.
 */
export function zipMemberBytesAcceptable(args: {
  decodedBytes: number;
  /** Null when the file was discovered in `files/` and is not in the manifest. */
  manifestByteSize: number | null;
  uncompressedSoFar: number;
  uncompressedCap: number;
}): { ok: true } | { ok: false; reason: ZipMemberByteReject } {
  if (
    args.manifestByteSize != null &&
    args.decodedBytes !== args.manifestByteSize
  ) {
    return { ok: false, reason: 'size_mismatch' };
  }
  if (args.decodedBytes > MAX_BYTES_PER_FILE) {
    return { ok: false, reason: 'file_too_large' };
  }
  if (args.uncompressedSoFar + args.decodedBytes > args.uncompressedCap) {
    return { ok: false, reason: 'zip_too_large' };
  }
  return { ok: true };
}

export type AttachmentSizeRow = {
  byteSize: number;
};

export type AttachmentLimitCode = 'count' | 'file_size' | 'total_size';

export type AttachmentLimitError = {
  code: AttachmentLimitCode;
  message: string;
};

/**
 * Fail-fast check before persisting a new attachment (or committing a temp).
 * Returns null when the add is allowed.
 */
export function validateAddAttachment(
  existing: AttachmentSizeRow[],
  candidate: AttachmentSizeRow,
): AttachmentLimitError | null {
  if (existing.length >= MAX_ATTACHMENTS_PER_TRANSACTION) {
    return {
      code: 'count',
      message: `You can attach at most ${MAX_ATTACHMENTS_PER_TRANSACTION} files.`,
    };
  }

  if (candidate.byteSize > MAX_BYTES_PER_FILE) {
    return {
      code: 'file_size',
      message: 'Each file must be 10 MB or smaller.',
    };
  }

  const existingTotal = existing.reduce((sum, row) => sum + row.byteSize, 0);
  if (existingTotal + candidate.byteSize > MAX_BYTES_PER_TRANSACTION) {
    return {
      code: 'total_size',
      message: 'Attachments must total 25 MB or less.',
    };
  }

  return null;
}
