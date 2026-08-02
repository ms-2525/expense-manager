/**
 * Fixed export file name stamp (ticket 09).
 * Always `all_transactions_export_YYYY-MM-DD_HH-MM.xlsx` — 24h, not Settings formats.
 */

import { format } from 'date-fns';

export const EXPORT_FILE_PREFIX = 'all_transactions_export_';
export const EXPORT_FILE_EXT = '.xlsx';

/**
 * Pure filename from a wall-clock Date (export moment).
 * Stamp: `YYYY-MM-DD_HH-MM` in local 24-hour time.
 */
export function buildExportFileName(at: Date = new Date()): string {
  const stamp = format(at, 'yyyy-MM-dd_HH-mm');
  return `${EXPORT_FILE_PREFIX}${stamp}${EXPORT_FILE_EXT}`;
}

/** Official template download name (stable, no wall-clock stamp). */
export function buildTemplateFileName(): string {
  return 'ExpenseManager_import_template.xlsx';
}
