/**
 * Phase A SQLite DDL — column names match PRD §27 (shared with Supabase later).
 */

import { getCashbackCapCreateStatements } from '@/features/cashbackCap/storage/tables';
import { getBillTrackerCreateStatements } from '@/features/billTracker/storage/tables';
import { getBudgetCreateStatements } from '@/features/budget/storage/tables';
import { getPayeeAliasCreateStatements } from '@/features/smsPayeeAliases/storage/tables';
import { getSmsMappingCreateStatements } from '@/features/smsMappings/storage/tables';

export const DATABASE_NAME = 'expense_manager.db';
/**
 * v2: date_display_format
 * v3: amount_display_format (UI only; money storage stays integer minor units)
 * v4: account_types + accounts.type free-text nullable (ticket 03b)
 * v5: sort_order on masters (categories, subcategories, payment_modes, tags, payees)
 * v6: emoji icon on subcategories + payees; masters use emoji (not Ionicons keys)
 * v7: cashback_rates master (percent_bp; Global path; account_id ready for Account-wise)
 * v8: time_display_format (12h / 24h UI only; storage stays HH:mm)
 * v9: Account-wise unique indexes on masters (account_id NOT NULL) — ticket 06
 * v10: master scope value rename individual → account_wise (UI: Account-wise)
 * v11: home_period_anchor (restore stepped day/week/month/year windows) — ticket 08
 * v12: transactions.status allows `sms`; nullable `sms_body`
 * v13: transactions.status allows `excel_import` (ticket 09 Excel import source)
 * v14: SMS helper tables (sms_sync_state, sms_helper_settings,
 *     sms_account_keywords, sms_fingerprint_state) — PRD-sms §12.2
 *     Dev: wipe local DB to pick up CHECK changes — no alter migration;
 *     CREATE TABLE is source of truth for new installs.
 * v15: recurring_templates.skip_dates (JSON ISO list) — mid-list Cancel
 *     must not re-prompt that due (ticket 10)
 * v16: transaction_attachments (local-only file metadata; bytes on disk;
 *     never cloud-synced) — PRD-attachments / A01. No ALTER migration;
 *     CREATE TABLE is source of truth for new installs / wiped DBs.
 * v17: indexes for master delete impact counts + reassignment updates
 *     (transactions by category_id / subcategory_id / payee / payment_mode).
 * v18: user_profile.group_accounts_by_type (UI: group Home/Accounts by type)
 * v19: credit-card opening_balance_minor flipped to cash-flow polarity
 *     (debt negative; same signed-delta path as bank accounts)
 * v20: recurring_templates.transaction_time (optional HH:mm stamp for
 *     Accept / catch-up posts; schedule stay date-only)
 * v21: sms_helper_settings parsing_enabled + live_notifications_enabled (default Off)
 * v22: repair — add parsing/live columns when v21 was stamped without ALTER
 *     (notes commit bumped SCHEMA_VERSION + CREATE only; existing DBs skipped v21)
 * v23–v24: SMS autofill learning tables — retired in v34 (dropped;
 *     silent Autofill is gone, features/smsMappings is what ships)
 * v25: categories.is_investment (expense categories only; reporting flag)
 * v26: user_profile card payment reminder prefs (Android daily tray)
 * v27: recurring_template_tags (rule tags inherited by catch-up posts)
 * v28: budgets table (features/budget — discardable Wayfinder)
 * v29: bill trackers (features/billTracker — cycle/due calendar, not accounts)
 * v30: cashback_rate_set on transactions + recurring_templates
 *     (0 = blank / no rate; 1 = a % was set, including 0%). Existing
 *     cashback_percent_bp > 0 rows are marked set. Remaining 0s stay no rate.
 * v31: partial unique index on recurring occurrence
 *     (user_id, recurring_template_id, transaction_date) WHERE
 *     status = 'recurring' AND recurring_template_id IS NOT NULL.
 *     Catch-up Accept cannot post the same template+date twice.
 * v32: cashback cap rules (features/cashbackCap — discardable)
 * v33: sms mappings (features/smsMappings — discardable)
 * v34: drop retired SMS autofill tables (observations discarded;
 *     features/smsMappings is the only SMS labeller)
 * v35: payee_aliases (features/smsPayeeAliases — discardable)
 * v36: reward_point_value_paise on accounts + transactions
 *     (features/rewardConversion — discardable; DEFAULT 100 = ₹1.00
 *     neutral, so every existing row reads as today).
 * v37: bank_check_days — one bank amount per account per calendar day.
 *     CREATE IF NOT EXISTS. Does not rewrite transactions.
 * v38: accounts.minimum_balance_minor (non-card floor for the header
 *     Remaining line; nullable, no default — blank means no floor).
 *     Idempotent ADD COLUMN. Does not rewrite transactions.
 *
 * Keep this history. CREATE is the full current schema for new installs;
 * runMigrations in db.ts upgrades existing device files and stamps
 * schema_migrations after **each** step (not only at SCHEMA_VERSION).
 * Do not squash data-rewriting versions because the app is not in a store.
 */
export const SCHEMA_VERSION = 38;

export const PHASE_A_TABLES = [
  'user_profile',
  'device_session',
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
  'transactions',
  'transaction_tags',
  'transaction_attachments',
  'account_notes',
  'account_note_attachments',
  'recurring_templates',
  'recurring_template_tags',
  'sms_sync_state',
  'sms_helper_settings',
  'sms_account_keywords',
  'sms_fingerprint_state',
  'sms_mappings',
  'budgets',
  'bill_trackers',
  'bill_tracker_cycles',
  'bill_tracker_payments',
  'bill_tracker_notes',
  'bill_tracker_note_attachments',
  'cashback_cap_period_overrides',
  'cashback_cap_rule_rates',
  'cashback_cap_rules',
  'schema_migrations',
] as const;

export type PhaseATable = (typeof PHASE_A_TABLES)[number];

/** Product tables only (excludes internal schema_migrations). */
export const PHASE_A_PRODUCT_TABLES = PHASE_A_TABLES.filter(
  (t) => t !== 'schema_migrations',
);

/** v27 join — also used by migrate so existing DBs pick it up without a wipe. */
/** v37 — also used by migrate so an existing ledger picks the table up without a wipe. */
export function getBankCheckDayCreateStatements(): string[] {
  return [
    `CREATE TABLE IF NOT EXISTS bank_check_days (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL REFERENCES user_profile(id),
      account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      check_date TEXT NOT NULL,
      amount_minor INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_bank_check_days_account_date
      ON bank_check_days(account_id, check_date)`,
    `CREATE INDEX IF NOT EXISTS idx_bank_check_days_user_account
      ON bank_check_days(user_id, account_id)`,
  ];
}

export function getRecurringTemplateTagsCreateStatements(): string[] {
  return [
    `CREATE TABLE IF NOT EXISTS recurring_template_tags (
      template_id TEXT NOT NULL REFERENCES recurring_templates(id) ON DELETE CASCADE,
      tag_id TEXT NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES user_profile(id),
      PRIMARY KEY (template_id, tag_id)
    )`,
    `CREATE INDEX IF NOT EXISTS idx_recurring_template_tags_user_tag
      ON recurring_template_tags(user_id, tag_id)`,
  ];
}

export function getCreateStatements(): string[] {
  return [
    `CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY NOT NULL,
      applied_at TEXT NOT NULL
    )`,

    `CREATE TABLE IF NOT EXISTS user_profile (
      id TEXT PRIMARY KEY NOT NULL,
      data_mode TEXT NOT NULL CHECK (data_mode IN ('offline', 'online')),
      email TEXT,
      display_name TEXT,
      currency_symbol TEXT NOT NULL DEFAULT '₹',
      currency_code TEXT NOT NULL DEFAULT 'INR',
      fy_start_month INTEGER NOT NULL DEFAULT 4 CHECK (fy_start_month BETWEEN 1 AND 12),
      home_period_type TEXT NOT NULL DEFAULT 'month'
        CHECK (home_period_type IN ('day', 'week', 'month', 'year', 'custom')),
      home_period_custom_start TEXT,
      home_period_custom_end TEXT,
      home_period_anchor TEXT,
      pin_hash TEXT,
      lifetime_creates_used INTEGER NOT NULL DEFAULT 0,
      lifetime_creates_limit INTEGER NOT NULL DEFAULT 100,
      plan_tier TEXT NOT NULL DEFAULT 'free' CHECK (plan_tier IN ('free', 'subscribed')),
      next_display_txn_seq INTEGER NOT NULL DEFAULT 1,
      date_display_format TEXT NOT NULL DEFAULT 'DD-MM-YYYY'
        CHECK (date_display_format IN (
          'DD-MM-YYYY', 'DD-MMM-YYYY', 'YYYY-MM-DD', 'MM-DD-YYYY'
        )),
      amount_display_format TEXT NOT NULL DEFAULT 'indian'
        CHECK (amount_display_format IN ('indian', 'western', 'integer')),
      time_display_format TEXT NOT NULL DEFAULT '24h'
        CHECK (time_display_format IN ('12h', '24h')),
      group_accounts_by_type INTEGER NOT NULL DEFAULT 0
        CHECK (group_accounts_by_type IN (0, 1)),
      card_payment_reminder_enabled INTEGER NOT NULL DEFAULT 0
        CHECK (card_payment_reminder_enabled IN (0, 1)),
      card_payment_reminder_time TEXT NOT NULL DEFAULT '09:00',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,

    `CREATE TABLE IF NOT EXISTS device_session (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL REFERENCES user_profile(id),
      device_key TEXT NOT NULL,
      device_label TEXT,
      is_active INTEGER NOT NULL DEFAULT 0 CHECK (is_active IN (0, 1)),
      last_seen_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    )`,

    `CREATE INDEX IF NOT EXISTS idx_device_session_user
      ON device_session(user_id)`,

    `CREATE TABLE IF NOT EXISTS account_types (
      user_id TEXT NOT NULL REFERENCES user_profile(id),
      name TEXT NOT NULL,
      is_system INTEGER NOT NULL DEFAULT 0 CHECK (is_system IN (0, 1)),
      is_credit_card INTEGER NOT NULL DEFAULT 0 CHECK (is_credit_card IN (0, 1)),
      sort_order INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (user_id, name)
    )`,

    `CREATE INDEX IF NOT EXISTS idx_account_types_user_sort
      ON account_types(user_id, sort_order, name)`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_account_types_user_name_ci
      ON account_types(user_id, lower(name))`,

    /**
     * type = account_types.name (soft FK) or NULL for blank.
     * Card behaviour is resolved via account_types.is_credit_card — not enum codes.
     */
    `CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL REFERENCES user_profile(id),
      name TEXT NOT NULL,
      type TEXT,
      opening_balance_minor INTEGER NOT NULL,
      opening_as_of_date TEXT NOT NULL,
      credit_limit_minor INTEGER,
      billing_cycle_day INTEGER CHECK (billing_cycle_day IS NULL OR billing_cycle_day BETWEEN 1 AND 31),
      /** Days after statement close (grace), not day-of-month. Typical 18–20. */
      payment_due_day INTEGER CHECK (payment_due_day IS NULL OR payment_due_day BETWEEN 1 AND 45),
      /** Non-card floor for the header Remaining line (blank = no floor). */
      minimum_balance_minor INTEGER,
      color_hex TEXT,
      icon TEXT,
      sort_order INTEGER,
      /** 1 pt = ₹X in paise; 100 = ₹1.00 neutral (features/rewardConversion). */
      reward_point_value_paise INTEGER NOT NULL DEFAULT 100,
      is_archived INTEGER NOT NULL DEFAULT 0 CHECK (is_archived IN (0, 1)),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,

    `CREATE INDEX IF NOT EXISTS idx_accounts_user ON accounts(user_id)`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_accounts_user_name
      ON accounts(user_id, lower(name))`,

    `CREATE TABLE IF NOT EXISTS master_scope_settings (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL REFERENCES user_profile(id),
      master_type TEXT NOT NULL
        CHECK (master_type IN (
          'category', 'subcategory', 'payment_mode', 'tag', 'payee', 'cashback_rate'
        )),
      scope TEXT NOT NULL CHECK (scope IN ('global', 'account_wise')),
      updated_at TEXT NOT NULL,
      UNIQUE (user_id, master_type)
    )`,

    `CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL REFERENCES user_profile(id),
      name TEXT NOT NULL,
      kind TEXT NOT NULL CHECK (kind IN ('income', 'expense')),
      account_id TEXT REFERENCES accounts(id),
      is_system INTEGER NOT NULL DEFAULT 0 CHECK (is_system IN (0, 1)),
      is_investment INTEGER NOT NULL DEFAULT 0 CHECK (is_investment IN (0, 1)),
      icon TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,

    `CREATE INDEX IF NOT EXISTS idx_categories_user ON categories(user_id)`,
    `CREATE INDEX IF NOT EXISTS idx_categories_user_account
      ON categories(user_id, account_id)`,
    `CREATE INDEX IF NOT EXISTS idx_categories_user_sort
      ON categories(user_id, sort_order, name)`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_categories_user_kind_name_global
      ON categories(user_id, kind, lower(name)) WHERE account_id IS NULL`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_categories_user_kind_name_individual
      ON categories(user_id, account_id, kind, lower(name)) WHERE account_id IS NOT NULL`,

    `CREATE TABLE IF NOT EXISTS subcategories (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL REFERENCES user_profile(id),
      category_id TEXT NOT NULL REFERENCES categories(id),
      name TEXT NOT NULL,
      account_id TEXT REFERENCES accounts(id),
      icon TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,

    `CREATE INDEX IF NOT EXISTS idx_subcategories_user ON subcategories(user_id)`,
    `CREATE INDEX IF NOT EXISTS idx_subcategories_category ON subcategories(category_id)`,
    `CREATE INDEX IF NOT EXISTS idx_subcategories_parent_sort
      ON subcategories(category_id, sort_order, name)`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_subcategories_parent_name_global
      ON subcategories(user_id, category_id, lower(name)) WHERE account_id IS NULL`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_subcategories_parent_name_individual
      ON subcategories(user_id, category_id, account_id, lower(name)) WHERE account_id IS NOT NULL`,

    `CREATE TABLE IF NOT EXISTS payment_modes (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL REFERENCES user_profile(id),
      name TEXT NOT NULL,
      account_id TEXT REFERENCES accounts(id),
      icon TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,

    `CREATE INDEX IF NOT EXISTS idx_payment_modes_user ON payment_modes(user_id)`,
    `CREATE INDEX IF NOT EXISTS idx_payment_modes_user_account
      ON payment_modes(user_id, account_id)`,
    `CREATE INDEX IF NOT EXISTS idx_payment_modes_user_sort
      ON payment_modes(user_id, sort_order, name)`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_payment_modes_user_name_global
      ON payment_modes(user_id, lower(name)) WHERE account_id IS NULL`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_payment_modes_user_name_individual
      ON payment_modes(user_id, account_id, lower(name)) WHERE account_id IS NOT NULL`,

    `CREATE TABLE IF NOT EXISTS tags (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL REFERENCES user_profile(id),
      name TEXT NOT NULL,
      account_id TEXT REFERENCES accounts(id),
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,

    `CREATE INDEX IF NOT EXISTS idx_tags_user ON tags(user_id)`,
    `CREATE INDEX IF NOT EXISTS idx_tags_user_sort
      ON tags(user_id, sort_order, name)`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_tags_user_name_global
      ON tags(user_id, lower(name)) WHERE account_id IS NULL`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_tags_user_name_individual
      ON tags(user_id, account_id, lower(name)) WHERE account_id IS NOT NULL`,

    `CREATE TABLE IF NOT EXISTS payees (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL REFERENCES user_profile(id),
      name TEXT NOT NULL,
      account_id TEXT REFERENCES accounts(id),
      icon TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,

    `CREATE INDEX IF NOT EXISTS idx_payees_user ON payees(user_id)`,
    `CREATE INDEX IF NOT EXISTS idx_payees_user_sort
      ON payees(user_id, sort_order, name)`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_payees_user_name_global
      ON payees(user_id, lower(name)) WHERE account_id IS NULL`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_payees_user_name_individual
      ON payees(user_id, account_id, lower(name)) WHERE account_id IS NOT NULL`,

    /**
     * Cashback % quick-picks (master). Transactions store cashback_percent_bp
     * (the number), not a FK — editing/deleting a rate never rewrites history.
     * account_id NULL = Global; non-null reserved for Account-wise scope.
     */
    `CREATE TABLE IF NOT EXISTS cashback_rates (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL REFERENCES user_profile(id),
      percent_bp INTEGER NOT NULL
        CHECK (percent_bp >= 0 AND percent_bp <= 100000),
      account_id TEXT REFERENCES accounts(id),
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,

    `CREATE INDEX IF NOT EXISTS idx_cashback_rates_user ON cashback_rates(user_id)`,
    `CREATE INDEX IF NOT EXISTS idx_cashback_rates_user_account
      ON cashback_rates(user_id, account_id)`,
    `CREATE INDEX IF NOT EXISTS idx_cashback_rates_user_sort
      ON cashback_rates(user_id, sort_order, percent_bp)`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_cashback_rates_user_bp_global
      ON cashback_rates(user_id, percent_bp) WHERE account_id IS NULL`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_cashback_rates_user_bp_individual
      ON cashback_rates(user_id, account_id, percent_bp) WHERE account_id IS NOT NULL`,

    `CREATE TABLE IF NOT EXISTS recurring_templates (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL REFERENCES user_profile(id),
      name TEXT,
      is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
      type TEXT NOT NULL CHECK (type IN ('income', 'expense', 'transfer')),
      income_amount_minor INTEGER NOT NULL DEFAULT 0,
      expense_amount_minor INTEGER NOT NULL DEFAULT 0,
      transfer_amount_minor INTEGER NOT NULL DEFAULT 0,
      outflow_account_id TEXT REFERENCES accounts(id),
      inflow_account_id TEXT REFERENCES accounts(id),
      category_id TEXT REFERENCES categories(id),
      subcategory_id TEXT REFERENCES subcategories(id),
      payment_mode_id TEXT REFERENCES payment_modes(id),
      payee_id TEXT REFERENCES payees(id),
      remarks TEXT,
      cashback_percent_bp INTEGER NOT NULL DEFAULT 0,
      /** 0 = no rate (blank). 1 = percent was set, including 0%. */
      cashback_rate_set INTEGER NOT NULL DEFAULT 0
        CHECK (cashback_rate_set IN (0, 1)),
      pattern TEXT NOT NULL CHECK (pattern IN (
        'daily', 'weekly_once', 'weekly_multi', 'monthly_once', 'annually_once'
      )),
      weekly_weekday INTEGER,
      weekly_days_mask INTEGER,
      month_day INTEGER,
      annual_month INTEGER,
      annual_day INTEGER,
      start_date TEXT NOT NULL,
      /** Optional clock time (HH:mm) stamped on Accept; catch-up is still date-based. */
      transaction_time TEXT,
      end_date TEXT,
      last_posted_date TEXT,
      next_due_date TEXT,
      /** JSON array of ISO dates cancelled without posting (catch-up Cancel). */
      skip_dates TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,

    `CREATE INDEX IF NOT EXISTS idx_recurring_user ON recurring_templates(user_id)`,
    `CREATE INDEX IF NOT EXISTS idx_recurring_user_active
      ON recurring_templates(user_id, is_active)`,
    `CREATE INDEX IF NOT EXISTS idx_recurring_next_due
      ON recurring_templates(next_due_date)`,

    ...getRecurringTemplateTagsCreateStatements(),

    `CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL REFERENCES user_profile(id),
      display_id TEXT NOT NULL,
      transaction_date TEXT NOT NULL,
      transaction_time TEXT,
      sort_key INTEGER NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('income', 'expense', 'transfer')),
      income_amount_minor INTEGER NOT NULL DEFAULT 0,
      expense_amount_minor INTEGER NOT NULL DEFAULT 0,
      transfer_amount_minor INTEGER NOT NULL DEFAULT 0,
      outflow_account_id TEXT REFERENCES accounts(id),
      inflow_account_id TEXT REFERENCES accounts(id),
      category_id TEXT REFERENCES categories(id),
      subcategory_id TEXT REFERENCES subcategories(id),
      payment_mode_id TEXT REFERENCES payment_modes(id),
      payee_id TEXT REFERENCES payees(id),
      remarks TEXT,
      cashback_percent_bp INTEGER NOT NULL DEFAULT 0,
      /** 0 = no rate (blank). 1 = percent was set, including 0%. */
      cashback_rate_set INTEGER NOT NULL DEFAULT 0
        CHECK (cashback_rate_set IN (0, 1)),
      /** Snapshot of the card value at create; 100 = neutral. */
      reward_point_value_paise INTEGER NOT NULL DEFAULT 100,
      linked_transaction_id TEXT REFERENCES transactions(id),
      is_reconciled INTEGER NOT NULL DEFAULT 0 CHECK (is_reconciled IN (0, 1)),
      status TEXT NOT NULL DEFAULT 'manual'
        CHECK (status IN ('manual', 'recurring', 'sms', 'excel_import')),
      /** Full raw SMS while attached; null if none / detached (PRD-sms). */
      sms_body TEXT,
      recurring_template_id TEXT REFERENCES recurring_templates(id),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,

    `CREATE UNIQUE INDEX IF NOT EXISTS idx_transactions_user_display
      ON transactions(user_id, display_id)`,
    `CREATE INDEX IF NOT EXISTS idx_transactions_user_date_sort
      ON transactions(user_id, transaction_date, sort_key)`,
    `CREATE INDEX IF NOT EXISTS idx_transactions_outflow
      ON transactions(outflow_account_id)`,
    `CREATE INDEX IF NOT EXISTS idx_transactions_inflow
      ON transactions(inflow_account_id)`,
    `CREATE INDEX IF NOT EXISTS idx_transactions_recurring
      ON transactions(recurring_template_id)`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_transactions_recurring_occurrence
      ON transactions(user_id, recurring_template_id, transaction_date)
      WHERE status = 'recurring' AND recurring_template_id IS NOT NULL`,
    `CREATE INDEX IF NOT EXISTS idx_transactions_linked
      ON transactions(linked_transaction_id)`,
    // Master delete / reassignment paths (COUNT + UPDATE by foreign key).
    `CREATE INDEX IF NOT EXISTS idx_transactions_user_category
      ON transactions(user_id, category_id)`,
    `CREATE INDEX IF NOT EXISTS idx_transactions_user_subcategory
      ON transactions(user_id, subcategory_id)`,
    `CREATE INDEX IF NOT EXISTS idx_transactions_user_payee
      ON transactions(user_id, payee_id)`,
    `CREATE INDEX IF NOT EXISTS idx_transactions_user_payment_mode
      ON transactions(user_id, payment_mode_id)`,

    `CREATE TABLE IF NOT EXISTS transaction_tags (
      transaction_id TEXT NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
      tag_id TEXT NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES user_profile(id),
      PRIMARY KEY (transaction_id, tag_id)
    )`,

    /**
     * Local-only file attachment metadata (PRD-attachments).
     * Bytes live under app documents at storage_key — never sync online.
     */
    `CREATE TABLE IF NOT EXISTS transaction_attachments (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL REFERENCES user_profile(id),
      transaction_id TEXT NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
      original_filename TEXT NOT NULL,
      content_type TEXT,
      byte_size INTEGER NOT NULL CHECK (byte_size >= 0),
      storage_key TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,

    `CREATE INDEX IF NOT EXISTS idx_transaction_attachments_user_tx
      ON transaction_attachments(user_id, transaction_id)`,
    `CREATE INDEX IF NOT EXISTS idx_transaction_attachments_user
      ON transaction_attachments(user_id)`,

    /**
     * One free-text notes pad per account (ticket 19).
     */
    `CREATE TABLE IF NOT EXISTS account_notes (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL REFERENCES user_profile(id),
      account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      body TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,

    `CREATE UNIQUE INDEX IF NOT EXISTS idx_account_notes_user_account
      ON account_notes(user_id, account_id)`,
    `CREATE INDEX IF NOT EXISTS idx_account_notes_user
      ON account_notes(user_id)`,

    `CREATE TABLE IF NOT EXISTS account_note_attachments (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL REFERENCES user_profile(id),
      account_note_id TEXT NOT NULL REFERENCES account_notes(id) ON DELETE CASCADE,
      original_filename TEXT NOT NULL,
      content_type TEXT,
      byte_size INTEGER NOT NULL CHECK (byte_size >= 0),
      storage_key TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,

    `CREATE INDEX IF NOT EXISTS idx_account_note_attachments_user_note
      ON account_note_attachments(user_id, account_note_id)`,
    `CREATE INDEX IF NOT EXISTS idx_account_note_attachments_user
      ON account_note_attachments(user_id)`,

    /** SMS helper — catch-up watermark (PRD-sms §12.2.1). */
    `CREATE TABLE IF NOT EXISTS sms_sync_state (
      user_id TEXT PRIMARY KEY NOT NULL REFERENCES user_profile(id),
      last_sms_sync_at TEXT,
      updated_at TEXT NOT NULL
    )`,

    /** SMS helper — global keyword chip groups (PRD-sms §12.2.2). */
    `CREATE TABLE IF NOT EXISTS sms_helper_settings (
      user_id TEXT PRIMARY KEY NOT NULL REFERENCES user_profile(id),
      expense_keywords_json TEXT NOT NULL,
      income_keywords_json TEXT NOT NULL,
      skip_keywords_json TEXT NOT NULL,
      currency_keywords_json TEXT NOT NULL,
      merchant_keywords_json TEXT NOT NULL,
      balance_keywords_json TEXT NOT NULL,
      exclude_account_numbers_json TEXT NOT NULL,
      parsing_enabled INTEGER NOT NULL DEFAULT 0,
      live_notifications_enabled INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    )`,

    /** SMS helper — per-account must-contain chips (PRD-sms §12.2.3). */
    `CREATE TABLE IF NOT EXISTS sms_account_keywords (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL REFERENCES user_profile(id),
      account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      keyword TEXT NOT NULL,
      created_at TEXT NOT NULL
    )`,

    `CREATE INDEX IF NOT EXISTS idx_sms_account_keywords_user_account
      ON sms_account_keywords(user_id, account_id)`,

    `CREATE UNIQUE INDEX IF NOT EXISTS idx_sms_account_keywords_unique
      ON sms_account_keywords(user_id, account_id, lower(keyword))`,

    /** SMS helper — global Cancel/Added fingerprint memory (PRD-sms §12.2.4). */
    `CREATE TABLE IF NOT EXISTS sms_fingerprint_state (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL REFERENCES user_profile(id),
      fingerprint TEXT NOT NULL,
      state TEXT NOT NULL CHECK (state IN ('cancelled', 'added')),
      transaction_id TEXT REFERENCES transactions(id) ON DELETE SET NULL,
      updated_at TEXT NOT NULL
    )`,

    `CREATE UNIQUE INDEX IF NOT EXISTS idx_sms_fingerprint_user_fp
      ON sms_fingerprint_state(user_id, fingerprint)`,

    `CREATE INDEX IF NOT EXISTS idx_sms_fingerprint_user_state
      ON sms_fingerprint_state(user_id, state)`,

    `CREATE INDEX IF NOT EXISTS idx_sms_fingerprint_transaction
      ON sms_fingerprint_state(transaction_id)`,

    // Single source of truth: features/smsPayeeAliases/storage/tables.ts
    ...getPayeeAliasCreateStatements(),

    // Single source of truth: features/smsMappings/storage/tables.ts
    ...getSmsMappingCreateStatements(),

    // Single source of truth: features/budget/storage/tables.ts
    ...getBudgetCreateStatements(),

    // Single source of truth: features/billTracker/storage/tables.ts
    ...getBillTrackerCreateStatements(),

    // Single source of truth: features/cashbackCap/storage/tables.ts
    ...getCashbackCapCreateStatements(),

    ...getBankCheckDayCreateStatements(),
  ];
}
