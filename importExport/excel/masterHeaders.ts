/**
 * Official master sheet names + row-1 headers (PRD §14.7).
 * Icon is a separate column (never embedded in Name).
 * Tags + Cashback Rates have no icon in the app schema.
 *
 * Accounts is export-only (Include masters ON); not in MASTER_SHEET_NAMES
 * so Import masters ignores it. Not on the download template.
 */

export const MASTER_SHEET_ACCOUNTS = 'Accounts' as const;
export const MASTER_SHEET_CATEGORIES = 'Categories' as const;
export const MASTER_SHEET_SUBCATEGORIES = 'Subcategories' as const;
export const MASTER_SHEET_PAYMENT_MODES = 'Payment Modes' as const;
export const MASTER_SHEET_TAGS = 'Tags' as const;
export const MASTER_SHEET_PAYEES = 'Payees' as const;
export const MASTER_SHEET_CASHBACK_RATES = 'Cashback Rates' as const;

/** Importable master sheets only (create-missing). */
export const MASTER_SHEET_NAMES = [
  MASTER_SHEET_CATEGORIES,
  MASTER_SHEET_SUBCATEGORIES,
  MASTER_SHEET_PAYMENT_MODES,
  MASTER_SHEET_TAGS,
  MASTER_SHEET_PAYEES,
  MASTER_SHEET_CASHBACK_RATES,
] as const;

/** Export-only Accounts sheet headers (Include masters). */
export const ACCOUNTS_HEADERS = [
  'Name',
  'Account Type',
  'Icon',
  'Opening Balance',
  'Opening As Of Date',
  'Current Balance',
  'Credit Limit',
  'Billing Cycle Day',
  'Payment Grace Period',
  'Archived',
] as const;

export type MasterSheetName = (typeof MASTER_SHEET_NAMES)[number];

/** Categories: Name, Kind, Icon, Investment (Yes/No; blank = No) */
export const CATEGORIES_HEADERS = [
  'Name',
  'Kind',
  'Icon',
  'Investment',
] as const;

/** Subcategories: Category Kind, Category, Name, Icon */
export const SUBCATEGORIES_HEADERS = [
  'Category Kind',
  'Category',
  'Name',
  'Icon',
] as const;

/** Payment modes / Payees: Name, Icon */
export const NAMED_ICON_MASTER_HEADERS = ['Name', 'Icon'] as const;

/** Tags: Name only (no icon field in schema) */
export const TAGS_HEADERS = ['Name'] as const;

/** Cashback rates: Percent only (no icon) */
export const CASHBACK_RATES_HEADERS = ['Percent'] as const;

export const MAX_MASTER_SHEET_ROWS = 150;

/**
 * Map a sheet tab name to the official master sheet label (case-insensitive).
 * e.g. "categories" / "CATEGORIES" → "Categories".
 */
export function resolveMasterSheetName(name: string): MasterSheetName | null {
  const key = name.trim().toLowerCase();
  if (!key) return null;
  return (
    MASTER_SHEET_NAMES.find((official) => official.toLowerCase() === key) ??
    null
  );
}

/** True if `name` is an importable master sheet (case-insensitive). */
export function isMasterSheetName(name: string): boolean {
  return resolveMasterSheetName(name) !== null;
}
