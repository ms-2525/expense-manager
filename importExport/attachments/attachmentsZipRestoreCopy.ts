/**
 * User-facing zip restore reject copy. Keep pick + importZip on this helper.
 */

export function attachmentsZipNoMatchMessage(args: {
  zipFileCount: number;
  recordCount: number;
}): string {
  if (args.recordCount === 0) {
    return 'The books have no attachment records. Restore the full backup first, then pick this zip. Nothing was restored.';
  }
  return `No matching attachment records found (${args.zipFileCount} file(s) in the zip, ${args.recordCount} record(s) in the books). Use the zip made with this backup. Nothing was restored.`;
}

/** Honest copy after a zip write stops mid-way. Never sounds like a clean restore. */
export function attachmentsZipPartialWriteMessage(
  landed: number,
  total: number,
): string {
  if (landed <= 0) {
    return 'Invalid attachments backup: a matched file was missing. No files were written.';
  }
  return `Attachments restore stopped after ${landed} of ${total} files. This is not a complete restore.`;
}

export function attachmentsZipWriteFailedMessage(rolledBack: boolean): string {
  if (rolledBack) {
    return 'Could not write attachments to this phone. No files were written; existing files were kept.';
  }
  return 'Could not write attachments to this phone, and some files may be incomplete. Check your attachments and try again.';
}

export function attachmentsZipSizeMismatchMessage(): string {
  return 'Invalid attachments backup: a file size does not match the manifest. No files were written.';
}

export function attachmentsZipTooLargeMessage(): string {
  return 'Attachments zip is too large to restore on this phone. No files were written.';
}

export function attachmentsZipFileTooLargeMessage(): string {
  return 'Invalid attachments backup: a file is larger than 10 MB. No files were written.';
}
