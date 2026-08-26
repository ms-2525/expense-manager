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
