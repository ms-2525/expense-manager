/**
 * Canonical Excel Transactions sheet headers (PRD §14).
 * Import template vs export superset stay explicit; one sheet name for both.
 */

export const IMPORT_HEADERS = [
  'Date',
  'Time',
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

/**
 * Import columns that are required always or by transaction type (PRD §14.8).
 * Template styles these headers bold + italic; optional columns are bold only.
 */
export const MANDATORY_IMPORT_HEADERS = [
  'Date',
  'Type',
  'Income Amount',
  'Expense Amount',
  'Transfer Amount',
  'Outflow Account',
  'Inflow Account',
  'Category',
] as const satisfies readonly ImportHeader[];

export type MandatoryImportHeader = (typeof MANDATORY_IMPORT_HEADERS)[number];

export function isMandatoryImportHeader(name: string): boolean {
  return (MANDATORY_IMPORT_HEADERS as readonly string[]).includes(name);
}

/** Columns that must never appear on the official import template. */
export const FORBIDDEN_IMPORT_HEADERS = [
  'Reconciled',
  'Balance',
  'Id',
  'User Id',
  'Money Flow',
  'Cashback Amount',
  'Reward Point Value',
  'Recurring Template',
  'Linked Parent Id',
  'Created At',
  'SMS Text',
  'Attachments',
  'Attachment Bytes',
  'Attachment Size (MB)',
  'Display Id',
  'Transaction Id',
  'Status',
  'Outflow Running Balance',
  'Inflow Running Balance',
  'Updated At',
] as const;

/**
 * Export Transactions sheet columns (PRD §14.4.1).
 * Multi-value cells (Tags, Attachments, Linked Transaction Id): comma + space, e.g. `Tag1, Tag2`.
 * Transaction Id = user-facing `T-######` (not internal UUID).
 * Attachment Size (MB) = sum of byte_size for all attachments on that transaction,
 * displayed as MB with two decimals (e.g. 0.22).
 */
export const EXPORT_HEADERS = [
  'Transaction Id',
  'Date',
  'Time',
  'Type',
  'Income Amount',
  'Expense Amount',
  'Transfer Amount',
  'Outflow Account',
  'Outflow Running Balance',
  'Inflow Account',
  'Inflow Running Balance',
  'Category',
  'Subcategory',
  'Payment Mode',
  'Tags',
  'Payee Payer',
  'Remarks',
  'Cashback Percent',
  'Cashback Amount',
  'Reward Point Value',
  'Linked Transaction Id',
  'Reconciled',
  'Status',
  'Recurring Template',
  'Linked Parent Id',
  'SMS Text',
  'Attachments',
  'Attachment Size (MB)',
  'Created At',
  'Updated At',
] as const;

/** Join multi-value export cells (tags, attachment filenames). */
export function joinExportList(values: readonly string[]): string {
  return values.filter((v) => v.trim().length > 0).join(', ');
}

/**
 * Normalize an Excel row-1 header for lookup (trim + case-insensitive).
 * Import matches columns by this key; order of columns does not matter.
 */
export function excelHeaderKey(name: string): string {
  return name.trim().toLowerCase();
}

/**
 * Map row-1 header labels → 0-based column index (case-insensitive).
 * First occurrence wins if the same key appears twice.
 */
export function excelHeaderIndexMap(headers: readonly string[]): Map<string, number> {
  const map = new Map<string, number>();
  headers.forEach((h, i) => {
    const key = excelHeaderKey(h);
    if (key && !map.has(key)) map.set(key, i);
  });
  return map;
}

/** Official headers that are missing from the sheet (case-insensitive). */
export function missingExcelHeaders(
  headers: readonly string[],
  required: readonly string[],
): string[] {
  const present = new Set(
    headers.map(excelHeaderKey).filter((k) => k.length > 0),
  );
  return required.filter((h) => !present.has(excelHeaderKey(h)));
}

/** Single transactions sheet name for import template and export (PRD §14). */
export const DATA_SHEET_NAME = 'Transactions';
export const INSTRUCTIONS_SHEET_NAME = 'Instructions';

export const MAX_IMPORT_DATA_ROWS = 1000;

export const DISPLAY_ID_PATTERN = /^T-\d{6}$/i;
