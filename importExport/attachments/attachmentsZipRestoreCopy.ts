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
