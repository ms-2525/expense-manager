/**
 * Settings → Accounts chrome: a failed load must not paint as empty.
 * Same rule as `attachmentsAllPaint` for the first-load hole (error + 0 rows).
 * Existing rows after a failed refresh stay on the list (not a full-page error).
 */

export type AccountsSettingsPaint = 'loading' | 'error' | 'empty' | 'list';

export function accountsSettingsPaint(input: {
  loading: boolean;
  error: string | null;
  rowCount: number;
}): AccountsSettingsPaint {
  if (input.loading) return 'loading';
  if (input.error && input.rowCount === 0) return 'error';
  if (input.rowCount === 0) return 'empty';
  return 'list';
}

export function accountsSettingsLoadErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Could not load accounts.';
}
