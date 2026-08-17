export const ATTACHMENTS_ZIP_OVERWRITE_TITLE = 'Overwrite matching photos?';

export function attachmentsZipOverwriteMessage(overwriteCount: number): string {
  return `${overwriteCount} file(s) already on this phone will be replaced. The ledger stays as it is.`;
}
