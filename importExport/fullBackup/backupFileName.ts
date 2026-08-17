/**
 * Fixed full-backup file name (ticket 15).
 * Always `WM$G-backup-YYYY-MM-DD_HH-MM.embackup` — local 24h.
 * Prefix comes from APP_SHORT_NAME. Restore accepts any .embackup (old ExpenseManager- names too).
 */

import { format } from 'date-fns';

import { APP_SHORT_NAME } from '@/domain/branding';

export const BACKUP_FILE_PREFIX = `${APP_SHORT_NAME}-backup-`;
export const BACKUP_FILE_EXT = '.embackup';

export function buildBackupFileName(at: Date = new Date()): string {
  const stamp = format(at, 'yyyy-MM-dd_HH-mm');
  return `${BACKUP_FILE_PREFIX}${stamp}${BACKUP_FILE_EXT}`;
}
