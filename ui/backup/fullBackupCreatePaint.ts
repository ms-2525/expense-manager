/**
 * Create-backup chrome: a failed summary load must not leave a spinner.
 * Same first-load hole as excelExportPaint (error + no data → Try again).
 */

export type FullBackupCreatePaint = 'loading' | 'error' | 'ready';

export function fullBackupCreatePaint(input: {
  loading: boolean;
  error: string | null;
  hasCounts: boolean;
}): FullBackupCreatePaint {
  if (input.loading) return 'loading';
  if (input.error || !input.hasCounts) return 'error';
  return 'ready';
}

export function fullBackupCreateLoadErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'Could not load backup summary.';
}
