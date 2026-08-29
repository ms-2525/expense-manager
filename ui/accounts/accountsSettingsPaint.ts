/**
 * Settings → Accounts chrome: a failed load must not paint as empty.
 * Same rule as `listRefreshPaint` (thin wrapper so callers keep this name).
 * Existing rows after a failed refresh stay on the list (not a full-page error).
 */

import {
  listRefreshPaint,
  type ListRefreshPaint,
} from '@/ui/presentation/listRefreshPaint';

export type AccountsSettingsPaint = ListRefreshPaint;

export function accountsSettingsPaint(input: {
  loading: boolean;
  error: string | null;
  rowCount: number;
}): AccountsSettingsPaint {
  return listRefreshPaint(input);
}

export function accountsSettingsLoadErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Could not load accounts.';
}
