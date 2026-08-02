/** Product caps — PRD/PRD-attachments.md v1.3 */

export const MAX_ATTACHMENTS_PER_TRANSACTION = 5;
export const MAX_BYTES_PER_FILE = 10 * 1024 * 1024;
export const MAX_BYTES_PER_TRANSACTION = 25 * 1024 * 1024;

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
      message: `You can attach at most ${MAX_ATTACHMENTS_PER_TRANSACTION} files per transaction.`,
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
      message: 'Attachments on one transaction must total 25 MB or less.',
    };
  }

  return null;
}
