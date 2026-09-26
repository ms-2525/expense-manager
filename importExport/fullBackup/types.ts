/**
 * Full backup file shape (ticket 15) — metadata only; no attachment bytes.
 */

export const FULL_BACKUP_FORMAT_VERSION = 1 as const;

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
