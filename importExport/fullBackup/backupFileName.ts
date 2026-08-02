/**
 * Fixed full-backup file name (ticket 15).
 * Always `ExpenseManager-backup-YYYY-MM-DD_HH-MM.embackup` — local 24h.
 */

import { format } from 'date-fns';

export const BACKUP_FILE_PREFIX = 'ExpenseManager-backup-';
export const BACKUP_FILE_EXT = '.embackup';

export function buildBackupFileName(at: Date = new Date()): string {
  const stamp = format(at, 'yyyy-MM-dd_HH-mm');
  return `${BACKUP_FILE_PREFIX}${stamp}${BACKUP_FILE_EXT}`;
}
