/**
 * Column lists for full-backup INSERT (ticket 15).
 * Column set matches CREATE TABLE; order here is the stable bind order.
 */

import type { BackupTableKey } from './types';

/**
 * Defaults for columns added after older `.embackup` files were written.
 * Used when restore binds a missing/null value into a NOT NULL column
 * (matches CREATE TABLE DEFAULT — do not invent new semantics here).
 */
export const RESTORE_COLUMN_DEFAULTS: Partial<
  Record<BackupTableKey, Readonly<Record<string, string | number>>>
> = {
  user_profile: {
    group_accounts_by_type: 0,
    card_payment_reminder_enabled: 0,
    card_payment_reminder_time: '09:00',
  },
  sms_helper_settings: {
    parsing_enabled: 0,
    live_notifications_enabled: 0,
  },
  categories: {
    is_investment: 0,
  },
  accounts: {
    is_archived: 0,
    reward_point_value_paise: 100,
  },
  transactions: {
    reward_point_value_paise: 100,
  },
};

export const TABLE_COLUMNS: Record<BackupTableKey, readonly string[]> = {
  user_profile: [
    'id',
    'data_mode',
    'email',
    'display_name',
    'currency_symbol',
    'currency_code',
    'fy_start_month',
    'home_period_type',
    'home_period_custom_start',
    'home_period_custom_end',
    'home_period_anchor',
    'pin_hash',
    'lifetime_creates_used',
    'lifetime_creates_limit',
    'plan_tier',
    'next_display_txn_seq',
    'date_display_format',
    'amount_display_format',
    'time_display_format',
    'group_accounts_by_type',
    'card_payment_reminder_enabled',
    'card_payment_reminder_time',
    'created_at',
    'updated_at',
  ],
  account_types: [
    'user_id',
    'name',
    'is_system',
    'is_credit_card',
    'sort_order',
    'created_at',
    'updated_at',
  ],
  accounts: [
    'id',
    'user_id',
    'name',
    'type',
    'opening_balance_minor',
    'opening_as_of_date',
    'credit_limit_minor',
    'billing_cycle_day',
    'payment_due_day',
    'minimum_balance_minor',
    'color_hex',
    'icon',
    'sort_order',
    'reward_point_value_paise',
    'is_archived',
    'created_at',
    'updated_at',
  ],
  bank_check_days: [
    'id',
    'user_id',
    'account_id',
    'check_date',
    'amount_minor',
    'created_at',
    'updated_at',
  ],
  master_scope_settings: [
    'id',
    'user_id',
    'master_type',
    'scope',
    'updated_at',
  ],
  categories: [
    'id',
    'user_id',
    'account_id',
    'name',
    'kind',
    'icon',
    'is_system',
    'is_investment',
    'sort_order',
    'created_at',
    'updated_at',
  ],
  subcategories: [
    'id',
    'user_id',
    'category_id',
    'account_id',
    'name',
    'icon',
    'sort_order',
    'created_at',
    'updated_at',
  ],
  payment_modes: [
    'id',
    'user_id',
    'account_id',
    'name',
    'icon',
    'sort_order',
    'created_at',
    'updated_at',
  ],
  tags: [
    'id',
    'user_id',
    'account_id',
    'name',
    'sort_order',
    'created_at',
    'updated_at',
  ],
  payees: [
    'id',
    'user_id',
    'account_id',
    'name',
    'icon',
    'sort_order',
    'created_at',
    'updated_at',
  ],
  payee_aliases: [
    'id',
    'user_id',
    'payee_id',
    'alias',
    'sort_order',
    'created_at',
  ],
  cashback_rates: [
    'id',
    'user_id',
    'account_id',
    'percent_bp',
    'sort_order',
    'created_at',
    'updated_at',
  ],
  recurring_templates: [
    'id',
    'user_id',
    'name',
    'is_active',
    'type',
    'income_amount_minor',
    'expense_amount_minor',
    'transfer_amount_minor',
    'outflow_account_id',
    'inflow_account_id',
    'category_id',
    'subcategory_id',
    'payment_mode_id',
    'payee_id',
    'remarks',
    'cashback_percent_bp',
    'cashback_rate_set',
    'pattern',
    'weekly_weekday',
    'weekly_days_mask',
    'month_day',
    'annual_month',
    'annual_day',
    'start_date',
    'transaction_time',
    'end_date',
    'last_posted_date',
    'next_due_date',
    'skip_dates',
    'created_at',
    'updated_at',
  ],
  recurring_template_tags: ['template_id', 'tag_id', 'user_id'],
  transactions: [
    'id',
    'user_id',
    'display_id',
    'transaction_date',
    'transaction_time',
    'sort_key',
    'type',
    'income_amount_minor',
    'expense_amount_minor',
    'transfer_amount_minor',
    'outflow_account_id',
    'inflow_account_id',
    'category_id',
    'subcategory_id',
    'payment_mode_id',
    'payee_id',
    'remarks',
    'cashback_percent_bp',
    'cashback_rate_set',
    'reward_point_value_paise',
    'linked_transaction_id',
    'is_reconciled',
    'status',
    'sms_body',
    'recurring_template_id',
    'created_at',
    'updated_at',
  ],
  transaction_tags: ['transaction_id', 'tag_id', 'user_id'],
  transaction_attachments: [
    'id',
    'user_id',
    'transaction_id',
    'original_filename',
    'content_type',
    'byte_size',
    'storage_key',
    'created_at',
    'updated_at',
  ],
  account_notes: [
    'id',
    'user_id',
    'account_id',
    'body',
    'created_at',
    'updated_at',
  ],
  account_note_attachments: [
    'id',
    'user_id',
    'account_note_id',
    'original_filename',
    'content_type',
    'byte_size',
    'storage_key',
    'created_at',
    'updated_at',
  ],
  sms_helper_settings: [
    'user_id',
    'expense_keywords_json',
    'income_keywords_json',
    'skip_keywords_json',
    'currency_keywords_json',
    'merchant_keywords_json',
    'balance_keywords_json',
    'exclude_account_numbers_json',
    'parsing_enabled',
    'live_notifications_enabled',
    'updated_at',
  ],
  sms_account_keywords: [
    'id',
    'user_id',
    'account_id',
    'keyword',
    'created_at',
  ],
  sms_sync_state: ['user_id', 'last_sms_sync_at', 'updated_at'],
  sms_fingerprint_state: [
    'id',
    'user_id',
    'fingerprint',
    'state',
    'transaction_id',
    'updated_at',
  ],
  sms_mappings: [
    'id',
    'user_id',
    'match',
    'category_id',
    'subcategory_id',
    'payee_id',
    'created_at',
    'updated_at',
  ],
  budgets: [
    'id',
    'user_id',
    'category_id',
    'subcategory_id',
    'parent_budget_id',
    'grain',
    'amount_minor',
    'start_iso',
    'end_iso',
    'created_at',
    'updated_at',
  ],
  bill_trackers: [
    'id',
    'user_id',
    'name',
    'icon',
    'billing_cycle_day',
    'payment_grace_days',
    'sort_order',
    'created_at',
    'updated_at',
  ],
  bill_tracker_cycles: [
    'id',
    'user_id',
    'tracker_id',
    'close_iso',
    'period_start_iso',
    'period_end_iso',
    'due_iso',
    'statement_amount_minor',
    'paid_ticked',
    'paid_ticked_on_iso',
    'created_at',
    'updated_at',
  ],
  bill_tracker_payments: [
    'id',
    'user_id',
    'cycle_id',
    'amount_minor',
    'paid_on_iso',
    'created_at',
    'updated_at',
  ],
  bill_tracker_notes: [
    'id',
    'user_id',
    'tracker_id',
    'body',
    'created_at',
    'updated_at',
  ],
  bill_tracker_note_attachments: [
    'id',
    'user_id',
    'bill_tracker_note_id',
    'original_filename',
    'content_type',
    'byte_size',
    'storage_key',
    'created_at',
    'updated_at',
  ],
  cashback_cap_rules: [
    'id',
    'user_id',
    'account_id',
    'period_kind',
    'cap_minor',
    'sort_order',
    'created_at',
    'updated_at',
  ],
  cashback_cap_rule_rates: ['rule_id', 'percent_bp'],
  cashback_cap_period_overrides: [
    'rule_id',
    'period_start_iso',
    'reversal_override_minor',
    'updated_at',
  ],
};

/** Delete children first when foreign_keys are on (fallback if PRAGMA fails). */
export const DELETE_ORDER: readonly string[] = [
  'transaction_tags',
  'transaction_attachments',
  'sms_mappings',
  'budgets',
  'transactions',
  'account_note_attachments',
  'account_notes',
  'bill_tracker_note_attachments',
  'bill_tracker_notes',
  'bill_tracker_payments',
  'bill_tracker_cycles',
  'bill_trackers',
  'cashback_cap_period_overrides',
  'cashback_cap_rule_rates',
  'cashback_cap_rules',
  'recurring_template_tags',
  'recurring_templates',
  'sms_account_keywords',
  'sms_helper_settings',
  'sms_fingerprint_state',
  'sms_sync_state',
  'cashback_rates',
  'tags',
  'payee_aliases',
  'payees',
  'payment_modes',
  'subcategories',
  'categories',
  'bank_check_days',
  'master_scope_settings',
  'accounts',
  'account_types',
  'device_session',
];

/** Insert parents first (profile updated separately). */
export const INSERT_ORDER: readonly BackupTableKey[] = [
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
];

function rowId(row: Record<string, unknown>): string {
  return typeof row.id === 'string' ? row.id.trim() : '';
}

function rowRef(row: Record<string, unknown>, column: string): string {
  const raw = row[column];
  return typeof raw === 'string' ? raw.trim() : '';
}

/**
 * Stable insert order within a self-referencing table (budgets parent slices,
 * transactions linked_transaction_id) so the self-FK survives if PRAGMA
 * foreign_keys=OFF does not take effect. Cycles keep original order.
 */
function orderSelfRefRows(
  rows: readonly Record<string, unknown>[],
  refColumn: string,
): Record<string, unknown>[] {
  const copy = [...rows];
  if (copy.length < 2) return copy;
  const ids = new Set<string>();
  for (const row of copy) {
    const id = rowId(row);
    if (id) ids.add(id);
  }
  const roots: Record<string, unknown>[] = [];
  const waiting = new Map<string, Record<string, unknown>[]>();
  for (const row of copy) {
    const ref = rowRef(row, refColumn);
    if (!ref || !ids.has(ref) || ref === rowId(row)) {
      roots.push(row);
      continue;
    }
    const list = waiting.get(ref) ?? [];
    list.push(row);
    waiting.set(ref, list);
  }
  const out: Record<string, unknown>[] = [];
  let index = 0;
  while (index < roots.length) {
    const row = roots[index++]!;
    out.push(row);
    const id = rowId(row);
    const kids = waiting.get(id);
    if (!kids) continue;
    waiting.delete(id);
    for (const kid of kids) roots.push(kid);
  }
  if (out.length < copy.length) {
    const placed = new Set(out);
    for (const row of copy) {
      if (!placed.has(row)) out.push(row);
    }
  }
  return out;
}

export function orderRowsForInsert(
  table: BackupTableKey,
  rows: readonly Record<string, unknown>[],
): Record<string, unknown>[] {
  if (table === 'budgets') return orderSelfRefRows(rows, 'parent_budget_id');
  if (table === 'transactions') {
    return orderSelfRefRows(rows, 'linked_transaction_id');
  }
  return [...rows];
}

/** Child tables scoped via `cashback_cap_rules.user_id`, not their own column. */
const CASHBACK_CAP_RULE_IDS_FOR_USER =
  '(SELECT id FROM cashback_cap_rules WHERE user_id = ?)';

/**
 * Backup load / restore delete for tables that are not filtered by `user_id`
 * directly (junction / override rows hang off a parent with `user_id`).
 */
export const BACKUP_USER_SCOPE_SQL: Partial<
  Record<
    BackupTableKey,
    Readonly<{ selectByUser: string; deleteByUser: string }>
  >
> = {
  cashback_cap_rule_rates: {
    selectByUser: `SELECT * FROM cashback_cap_rule_rates WHERE rule_id IN ${CASHBACK_CAP_RULE_IDS_FOR_USER}`,
    deleteByUser: `DELETE FROM cashback_cap_rule_rates WHERE rule_id IN ${CASHBACK_CAP_RULE_IDS_FOR_USER}`,
  },
  cashback_cap_period_overrides: {
    selectByUser: `SELECT * FROM cashback_cap_period_overrides WHERE rule_id IN ${CASHBACK_CAP_RULE_IDS_FOR_USER}`,
    deleteByUser: `DELETE FROM cashback_cap_period_overrides WHERE rule_id IN ${CASHBACK_CAP_RULE_IDS_FOR_USER}`,
  },
};

export function selectSqlForBackupTable(table: BackupTableKey): string {
  if (table === 'user_profile') {
    return 'SELECT * FROM user_profile WHERE id = ?';
  }
  return (
    BACKUP_USER_SCOPE_SQL[table]?.selectByUser ??
    `SELECT * FROM ${table} WHERE user_id = ?`
  );
}

/** `null` = skip (e.g. user_profile). */
export function deleteSqlForRestoreTable(table: string): string | null {
  if (table === 'user_profile') return null;
  const scoped = BACKUP_USER_SCOPE_SQL[table as BackupTableKey];
  if (scoped) return scoped.deleteByUser;
  return `DELETE FROM ${table} WHERE user_id = ?`;
}
