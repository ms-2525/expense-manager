/**
 * Full backup file shape (ticket 15) — metadata only; no attachment bytes.
 */

export const FULL_BACKUP_FORMAT_VERSION = 1 as const;

/** Earliest schema version that used the current `.embackup` format. */
export const MIN_RESTORABLE_SCHEMA_VERSION = 16;

/** ~64 MB cap before reading/parsing a backup file on a phone. */
export const MAX_BACKUP_FILE_BYTES = 64 * 1024 * 1024;
export const MAX_BACKUP_TABLE_ROWS = 200_000;
export const MAX_BACKUP_CELL_CHARS = 1_000_000;

export const BACKUP_TOO_LARGE_MESSAGE =
  'Backup file is too large to restore on this device.';

export const RESTORE_TOO_OLD_MESSAGE =
  'This backup was made with an older app version that can no longer be restored.';

/** Tables exported into `.embackup` (excludes `device_session` only). */
export const BACKUP_TABLE_KEYS = [
  'user_profile',
  'account_types',
  'accounts',
  'bank_check_days',
  'master_scope_settings',
  'categories',
  'subcategories',
  'payment_modes',
  'tags',
  'payees',
  'payee_aliases',
  'cashback_rates',
  'cashback_cap_rules',
  'cashback_cap_rule_rates',
  'cashback_cap_period_overrides',
  'recurring_templates',
  'recurring_template_tags',
  'transactions',
  'transaction_tags',
  'transaction_attachments',
  'account_notes',
  'account_note_attachments',
  'sms_helper_settings',
  'sms_account_keywords',
  'sms_sync_state',
  'sms_fingerprint_state',
  'sms_mappings',
  'budgets',
  'bill_trackers',
  'bill_tracker_cycles',
  'bill_tracker_payments',
  'bill_tracker_notes',
  'bill_tracker_note_attachments',
] as const;

export type BackupTableKey = (typeof BACKUP_TABLE_KEYS)[number];

export type BackupMasterCounts = {
  accounts: number;
  accountTypes: number;
  categories: number;
  subcategories: number;
  payees: number;
  paymentModes: number;
  tags: number;
  cashbackRates: number;
  recurringTemplates: number;
};

export type BackupTransactionCounts = {
  income: number;
  expense: number;
  transfer: number;
  total: number;
};

export type FullBackupCounts = {
  masters: BackupMasterCounts;
  transactions: BackupTransactionCounts;
  attachments: number;
  attachmentsBytes: number;
  /** Parent budget cards + leftover slices. */
  budgets: number;
  /** Bill tracker masters (not cycles). */
  billTrackers: number;
  accountNotes: number;
  smsFingerprints: number;
  /** Live SMS mapping rules (features/smsMappings). */
  smsMappings: number;
  /** Payee SMS aliases (features/smsPayeeAliases). */
  payeeAliases: number;
  /** Credit-card cashback cap rules (features/cashbackCap). */
  cashbackCapRules: number;
  /** Saved bank match days (bank_check_days). */
  bankCheckDays: number;
  transactionAttachments: number;
  accountNoteAttachments: number;
  billTrackerNoteAttachments: number;
  smsSyncState: number;
  masterScopeSettings: number;
  smsAccountKeywords: number;
  recurringTemplateTags: number;
  transactionTags: number;
  billTrackerCycles: number;
  billTrackerPayments: number;
  billTrackerNotes: number;
  cashbackCapRuleRates: number;
  cashbackCapPeriodOverrides: number;
};

export type BackupTableRows = Partial<
  Record<BackupTableKey, Record<string, unknown>[]>
>;

export type FullBackupFileV1 = {
  formatVersion: typeof FULL_BACKUP_FORMAT_VERSION;
  schemaVersion: number;
  exportedAt: string;
  counts: FullBackupCounts;
  tables: BackupTableRows;
};

export type ParseBackupOk = { ok: true; file: FullBackupFileV1 };
export type ParseBackupFail = { ok: false; message: string };
export type ParseBackupResult = ParseBackupOk | ParseBackupFail;

export type ValidateBackupOk = { ok: true };
export type ValidateBackupFail = { ok: false; message: string };
export type ValidateBackupResult = ValidateBackupOk | ValidateBackupFail;
