/**
 * Official master sheet names + row-1 headers (PRD §14.7).
 * Icon is a separate column (never embedded in Name).
 * Tags + Cashback Rates have no icon in the app schema.
 */

export const MASTER_SHEET_CATEGORIES = 'Categories' as const;
export const MASTER_SHEET_SUBCATEGORIES = 'Subcategories' as const;
export const MASTER_SHEET_PAYMENT_MODES = 'Payment Modes' as const;
export const MASTER_SHEET_TAGS = 'Tags' as const;
export const MASTER_SHEET_PAYEES = 'Payees' as const;
export const MASTER_SHEET_CASHBACK_RATES = 'Cashback Rates' as const;

export const MASTER_SHEET_NAMES = [
  MASTER_SHEET_CATEGORIES,
  MASTER_SHEET_SUBCATEGORIES,
  MASTER_SHEET_PAYMENT_MODES,
  MASTER_SHEET_TAGS,
  MASTER_SHEET_PAYEES,
  MASTER_SHEET_CASHBACK_RATES,
] as const;

export type MasterSheetName = (typeof MASTER_SHEET_NAMES)[number];

/** Categories: Name, Kind, Icon */
export const CATEGORIES_HEADERS = ['Name', 'Kind', 'Icon'] as const;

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

export const MAX_MASTER_SHEET_ROWS = 100;

export function isMasterSheetName(name: string): name is MasterSheetName {
  const key = name.trim();
  return (MASTER_SHEET_NAMES as readonly string[]).includes(key);
}
