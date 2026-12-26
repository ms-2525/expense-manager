/**
 * Official master sheet names + row-1 headers (PRD §14.7).
 * Icon is a separate column (never embedded in Name).
 * Tags + Cashback Rates have no icon in the app schema.
 *
 * Accounts / Account Types / Bill Trackers / Recurring / Budgets are
 * export-only (Include masters ON); not in MASTER_SHEET_NAMES so Import
 * masters ignores them. Not on the download template.
 */

export const MASTER_SHEET_ACCOUNTS = 'Accounts' as const;
export const MASTER_SHEET_ACCOUNT_TYPES = 'Account Types' as const;
export const MASTER_SHEET_BILL_TRACKERS = 'Bill Trackers' as const;
export const MASTER_SHEET_RECURRING = 'Recurring' as const;
export const MASTER_SHEET_BUDGETS = 'Budgets' as const;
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
  'Minimum Balance',
  'Archived',
  'Reward Point Value',
  'Notes',
  'Attachments',
  'Sort Order',
  'Color',
] as const;

/** Export-only Account Types master sheet. */
export const ACCOUNT_TYPES_HEADERS = [
  'Name',
  'Credit Card',
  'System',
  'Sort Order',
] as const;

/** Export-only Bill Trackers sheet (not ledger accounts). */
export const BILL_TRACKERS_HEADERS = [
  'Name',
  'Icon',
  'Billing Cycle Day',
  'Payment Grace Period',
  'Notes',
  'Attachments',
  'Sort Order',
] as const;

/** Export-only Recurring sheet (rules, not posted catch-up rows). */
export const RECURRING_HEADERS = [
  'Name',
  'Active',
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
  'Pattern',
  'Schedule',
  'Time',
  'Start Date',
  'End Date',
  'Last Posted Date',
  'Next Due Date',
  'Skip Dates',
] as const;

/** Export-only Budgets sheet (stored parent + sub-category cards). */
export const BUDGETS_HEADERS = [
  'Category',
  'Subcategory',
  'Role',
  'Kind',
  'Grain',
  'Amount',
  'Start Date',
  'End Date',
] as const;

export type MasterSheetName = (typeof MASTER_SHEET_NAMES)[number];

/** Categories: Name, Kind, Icon, Investment (Yes/No; blank = No) */
export const CATEGORIES_HEADERS = [
  'Name',
  'Kind',
  'Icon',
  'Investment',
] as const;

/** Export adds captured sort order (import accepts older sheets). */
export const CATEGORIES_EXPORT_HEADERS = [
  ...CATEGORIES_HEADERS,
  'Sort Order',
] as const;

/** Subcategories: Category Kind, Category, Name, Icon */
export const SUBCATEGORIES_HEADERS = [
  'Category Kind',
  'Category',
  'Name',
  'Icon',
] as const;

export const SUBCATEGORIES_EXPORT_HEADERS = [
  ...SUBCATEGORIES_HEADERS,
  'Sort Order',
] as const;

/** Payment modes / Payees: Name, Icon */
export const NAMED_ICON_MASTER_HEADERS = ['Name', 'Icon'] as const;
export const NAMED_ICON_EXPORT_HEADERS = [
  ...NAMED_ICON_MASTER_HEADERS,
  'Sort Order',
] as const;

/** Payees export includes aliases + sort order; import reads Aliases only (not Sort Order). */
export const PAYEES_EXPORT_HEADERS = [
  'Name',
  'Icon',
  'Aliases',
  'Sort Order',
] as const;

/** Import template shows the optional Aliases column (no Sort Order). */
export const PAYEES_TEMPLATE_HEADERS = [
  'Name',
  'Icon',
  'Aliases',
] as const;

/** Tags: Name only (no icon field in schema) */
export const TAGS_HEADERS = ['Name'] as const;
export const TAGS_EXPORT_HEADERS = ['Name', 'Sort Order'] as const;

/** Cashback rates: Percent only (no icon) */
export const CASHBACK_RATES_HEADERS = ['Percent'] as const;
export const CASHBACK_RATES_EXPORT_HEADERS = [
  'Percent',
  'Sort Order',
] as const;

export const MAX_MASTER_SHEET_ROWS = 150;
