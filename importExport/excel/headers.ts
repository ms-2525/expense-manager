/**
 * Canonical Excel Data sheet headers (PRD §14.5).
 * Exact strings — template, import, and docs stay aligned.
 */

export const IMPORT_HEADERS = [
  'Date',
  'Type',
  'Income Amount',
  'Expense Amount',
  'Transfer Amount',
  'Outflow Account',
  'Inflow Account',
  'Category',
  'Subcategory',
  'Payment Mode',
  'Tags',
  'Payee Payer',
  'Remarks',
  'Cashback Percent',
  'Linked Transaction Id',
] as const;

export type ImportHeader = (typeof IMPORT_HEADERS)[number];

/** Columns that must never appear on the official import template. */
export const FORBIDDEN_IMPORT_HEADERS = [
  'Reconciled',
  'Balance',
  'Id',
  'User Id',
  'Money Flow',
  'Cashback Amount',
  'Created At',
] as const;

/** Export workbook columns (import headers + backup-only fields). */
export const EXPORT_HEADERS = [
  'Display Id',
  ...IMPORT_HEADERS,
  'Reconciled',
  'Status',
] as const;

export const DATA_SHEET_NAME = 'Data';
export const INSTRUCTIONS_SHEET_NAME = 'Instructions';

export const MAX_IMPORT_DATA_ROWS = 1000;

export const DISPLAY_ID_PATTERN = /^T-\d{6}$/i;
