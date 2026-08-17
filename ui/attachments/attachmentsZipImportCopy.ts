export const ATTACHMENTS_ZIP_IMPORT_TITLE = 'Restore these photos?';

/** After pick, before any write — N matched files will rematch. */
export function attachmentsZipImportMessage(matchedCount: number): string {
  return `${matchedCount} file(s) will rematch to transactions and notes. The ledger stays as it is.`;
}

export const ATTACHMENTS_ZIP_IMPORT_CONFIRM = 'Restore';
