import * as SQLite from 'expo-sqlite';

import type { DataMode } from '@/storage/mode/dataMode';

import {
  ensureSystemAccountTypes,
  LEGACY_ACCOUNT_TYPE_CODES,
} from './accountTypes';
import {
  resetDbWriteChain,
  runDbWrite,
  withDbTransaction,
  type AppDatabase,
} from './dbWrite';
import { ensureStarterMasters } from './ensureMasters';
import { newId } from './ids';
import {
  DATABASE_NAME,
  getBankCheckDayCreateStatements,
  getCreateStatements,
  getRecurringTemplateTagsCreateStatements,
} from './schema';
import { buildSeedPlan } from './seed';
import { ensureSmsHelperStore } from './smsHelper';
import { getCashbackCapCreateStatements } from '@/features/cashbackCap/storage/tables';
import { getBillTrackerCreateStatements } from '@/features/billTracker/storage/tables';
import { getBudgetCreateStatements } from '@/features/budget/storage/tables';
import { getPayeeAliasCreateStatements } from '@/features/smsPayeeAliases/storage/tables';
import { getSmsMappingCreateStatements } from '@/features/smsMappings/storage/tables';

export type { AppDatabase } from './dbWrite';
export { runDbReadSnapshot, runDbWrite, runDbWriteOrInTxn, withDbTransaction } from './dbWrite';

let dbPromise: Promise<AppDatabase> | null = null;

/**
 * Connection-level SQLite tuning (safe defaults for a single-user mobile app).
 * WAL improves concurrent read-while-write; NORMAL sync is plenty for local data.
 */
async function configureSqliteConnection(db: AppDatabase): Promise<void> {
  // journal_mode returns a row; execAsync is fine for the rest.
  await db.execAsync('PRAGMA journal_mode = WAL;');
  await db.execAsync('PRAGMA synchronous = NORMAL;');
  await db.execAsync('PRAGMA foreign_keys = ON;');
  await db.execAsync('PRAGMA temp_store = MEMORY;');
  // Negative cache_size = KiB; ~4 MiB page cache.
  await db.execAsync('PRAGMA cache_size = -4000;');
}

export function openAppDatabase(): Promise<AppDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DATABASE_NAME);
      await configureSqliteConnection(db);
      return db;
    })();
  }
  return dbPromise;
}

/** Test helper — force a fresh connection handle next open. */
export function resetDatabaseHandle(): void {
  dbPromise = null;
  resetDbWriteChain();
}

async function tableColumnsLocal(
  db: AppDatabase,
  table: string,
): Promise<string[]> {
  const rows = await db.getAllAsync<{ name: string }>(
    `PRAGMA table_info(${table})`,
  );
  return rows.map((r) => r.name);
}

/**
 * Incremental migrations after CREATE IF NOT EXISTS.
 * New installs: CREATE in schema.ts is the full current schema.
 * Existing device DBs: these steps upgrade in place. Do not squash or
 * delete data-rewriting versions (v4 type codes, v6 icons, v10 scope,
 * v19 card opening sign, v30 cashback_rate_set, …) even if the app is
 * not in a store — the owner’s phone already has a ledger.
 * Never rewrite stored business dates — only add columns / metadata
 * (plus the versioned data rewrites listed above).
 *
 * Stamp `schema_migrations` after **each** successful step. Stamping only
 * at SCHEMA_VERSION after the whole runner lets a later throw re-run
 * one-shot money rewrites (v19 card opening sign).
 */
async function advanceSchemaVersion(
  db: AppDatabase,
  next: number,
): Promise<number> {
  await db.runAsync(
    'INSERT OR REPLACE INTO schema_migrations (version, applied_at) VALUES (?, ?)',
    next,
    new Date().toISOString(),
  );
  return next;
}

async function runMigrations(db: AppDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ version: number }>(
    'SELECT version FROM schema_migrations ORDER BY version DESC LIMIT 1',
  );
  let version = row?.version ?? 0;

  if (version < 2) {
    const cols = await tableColumnsLocal(db, 'user_profile');
    if (!cols.includes('date_display_format')) {
      // UI preference only. Ledger date columns remain ISO TEXT.
      await db.execAsync(
        `ALTER TABLE user_profile ADD COLUMN date_display_format TEXT NOT NULL DEFAULT 'DD-MM-YYYY'`,
      );
    }
    version = await advanceSchemaVersion(db, 2);
  }

  if (version < 3) {
    const cols = await tableColumnsLocal(db, 'user_profile');
    if (!cols.includes('amount_display_format')) {
      await db.execAsync(
        `ALTER TABLE user_profile ADD COLUMN amount_display_format TEXT NOT NULL DEFAULT 'indian'`,
      );
    }
    version = await advanceSchemaVersion(db, 3);
  }

  if (version < 4) {
    await migrateToV4AccountTypes(db);
    version = await advanceSchemaVersion(db, 4);
  }

  if (version < 5) {
    await migrateToV5MasterSortOrder(db);
    version = await advanceSchemaVersion(db, 5);
  }

  if (version < 6) {
    await migrateToV6MasterEmojiIcons(db);
    version = await advanceSchemaVersion(db, 6);
  }

  if (version < 7) {
    await migrateToV7CashbackRates(db);
    version = await advanceSchemaVersion(db, 7);
  }

  if (version < 8) {
    const cols = await tableColumnsLocal(db, 'user_profile');
    if (!cols.includes('time_display_format')) {
      // UI preference only. Transaction times remain storage HH:mm.
      await db.execAsync(
        `ALTER TABLE user_profile ADD COLUMN time_display_format TEXT NOT NULL DEFAULT '24h'`,
      );
    }
    version = await advanceSchemaVersion(db, 8);
  }

  if (version < 9) {
    await migrateToV9AccountWiseMasterIndexes(db);
    version = await advanceSchemaVersion(db, 9);
  }

  if (version < 10) {
    await migrateToV10AccountWiseScopeValue(db);
    version = await advanceSchemaVersion(db, 10);
  }

  if (version < 11) {
    const cols = await tableColumnsLocal(db, 'user_profile');
    if (!cols.includes('home_period_anchor')) {
      // Restore stepped Home period windows (day/week/month/year). UI only.
      await db.execAsync(
        `ALTER TABLE user_profile ADD COLUMN home_period_anchor TEXT`,
      );
    }
    version = await advanceSchemaVersion(db, 11);
  }

  // v12–v13 status CHECK changes are CREATE-only (dev wipe). No alter migration.

  if (version < 15) {
    const cols = await tableColumnsLocal(db, 'recurring_templates');
    if (!cols.includes('skip_dates')) {
      // Catch-up Cancel mid-list: persist skipped scheduled dates (ticket 10).
      await db.execAsync(
        `ALTER TABLE recurring_templates ADD COLUMN skip_dates TEXT`,
      );
    }
    version = await advanceSchemaVersion(db, 15);
  }

  // v16: transaction_attachments is CREATE-only (new installs / wiped DBs).

  if (version < 17) {
    await migrateToV17TransactionMasterIndexes(db);
    version = await advanceSchemaVersion(db, 17);
  }

  if (version < 18) {
    const cols = await tableColumnsLocal(db, 'user_profile');
    if (!cols.includes('group_accounts_by_type')) {
      // UI preference: Home + Settings → Accounts group under account types.
      await db.execAsync(
        `ALTER TABLE user_profile ADD COLUMN group_accounts_by_type INTEGER NOT NULL DEFAULT 0`,
      );
    }
    version = await advanceSchemaVersion(db, 18);
  }

  if (version < 19) {
    // One money path for all accounts: openings use cash-flow signs
    // (debt negative). Legacy card rows stored positive outstanding.
    // UPDATE + stamp in one txn so a failed stamp cannot double-flip.
    await withDbTransaction(db, async () => {
      await db.execAsync(
        `UPDATE accounts
         SET opening_balance_minor = -opening_balance_minor
         WHERE EXISTS (
           SELECT 1 FROM account_types t
           WHERE t.user_id = accounts.user_id
             AND t.name = accounts.type
             AND t.is_credit_card = 1
         )`,
      );
      version = await advanceSchemaVersion(db, 19);
    });
  }

  if (version < 20) {
    const cols = await tableColumnsLocal(db, 'recurring_templates');
    if (!cols.includes('transaction_time')) {
      // Optional HH:mm on template; stamped on catch-up Accept. Schedule stays date-only.
      await db.execAsync(
        `ALTER TABLE recurring_templates ADD COLUMN transaction_time TEXT`,
      );
    }
    version = await advanceSchemaVersion(db, 20);
  }

  if (version < 21) {
    await migrateSmsHelperFeatureToggleColumns(db);
    version = await advanceSchemaVersion(db, 21);
  }

  if (version < 22) {
    // Repair DBs that recorded schema v21 before the ALTER existed
    // (CREATE IF NOT EXISTS does not add columns to existing tables).
    await migrateSmsHelperFeatureToggleColumns(db);
    version = await advanceSchemaVersion(db, 22);
  }

  // v23–v24: SMS autofill tables — retired (feature deleted). v34 drops any
  // leftovers; devices below v25 step straight past these stamps.

  if (version < 25) {
    // Investment flag on expense categories (reporting only; default off).
    const cols = await tableColumnsLocal(db, 'categories');
    if (!cols.includes('is_investment')) {
      await db.execAsync(
        `ALTER TABLE categories ADD COLUMN is_investment INTEGER NOT NULL DEFAULT 0`,
      );
    }
    version = await advanceSchemaVersion(db, 25);
  }

  if (version < 26) {
    const cols = await tableColumnsLocal(db, 'user_profile');
    if (!cols.includes('card_payment_reminder_enabled')) {
      await db.execAsync(
        `ALTER TABLE user_profile ADD COLUMN card_payment_reminder_enabled INTEGER NOT NULL DEFAULT 0`,
      );
    }
    if (!cols.includes('card_payment_reminder_time')) {
      await db.execAsync(
        `ALTER TABLE user_profile ADD COLUMN card_payment_reminder_time TEXT NOT NULL DEFAULT '09:00'`,
      );
    }
    version = await advanceSchemaVersion(db, 26);
  }

  if (version < 27) {
    await migrateRecurringTemplateTags(db);
    version = await advanceSchemaVersion(db, 27);
  }

  if (version < 28) {
    await migrateBudgetTables(db);
    version = await advanceSchemaVersion(db, 28);
  }

  if (version < 29) {
    await migrateBillTrackerTables(db);
    version = await advanceSchemaVersion(db, 29);
  }

  if (version < 30) {
    await migrateCashbackRateSetColumns(db);
    version = await advanceSchemaVersion(db, 30);
  }

  if (version < 31) {
    await migrateRecurringOccurrenceUniqueIndex(db);
    version = await advanceSchemaVersion(db, 31);
  }

  if (version < 32) {
    await migrateCashbackCapTables(db);
    version = await advanceSchemaVersion(db, 32);
  }

  if (version < 33) {
    await migrateSmsMappingTables(db);
    version = await advanceSchemaVersion(db, 33);
  }

  if (version < 34) {
    await migrateDropSmsAutofillTables(db);
    version = await advanceSchemaVersion(db, 34);
  }

  if (version < 35) {
    await migratePayeeAliasTables(db);
    version = await advanceSchemaVersion(db, 35);
  }

  if (version < 36) {
    await migrateRewardPointValueColumns(db);
    version = await advanceSchemaVersion(db, 36);
  }

  if (version < 37) {
    await migrateBankCheckDays(db);
    version = await advanceSchemaVersion(db, 37);
  }

  if (version < 38) {
    await migrateMinimumBalanceColumn(db);
    version = await advanceSchemaVersion(db, 38);
  }
}

/**
 * v27: recurring rule tags (inherited by catch-up posts).
 * CREATE IF NOT EXISTS — safe if already present from a fresh install.
 */
async function migrateRecurringTemplateTags(db: AppDatabase): Promise<void> {
  for (const sql of getRecurringTemplateTagsCreateStatements()) {
    await db.execAsync(sql);
  }
}

/**
 * v28: Budget / Wayfinder cards (discardable `features/budget`).
 * CREATE IF NOT EXISTS — safe if already present from a fresh install.
 */
async function migrateBudgetTables(db: AppDatabase): Promise<void> {
  for (const sql of getBudgetCreateStatements()) {
    await db.execAsync(sql);
  }
}

/**
 * v29: Bill trackers (discardable `features/billTracker`).
 * CREATE IF NOT EXISTS — safe if already present from a fresh install.
 */
async function migrateBillTrackerTables(db: AppDatabase): Promise<void> {
  for (const sql of getBillTrackerCreateStatements()) {
    await db.execAsync(sql);
  }
}

/**
 * v32: Cashback cap rules (discardable `features/cashbackCap`).
 * CREATE IF NOT EXISTS — safe if already present from a fresh install.
 */
async function migrateCashbackCapTables(db: AppDatabase): Promise<void> {
  for (const sql of getCashbackCapCreateStatements()) {
    await db.execAsync(sql);
  }
}

/**
 * v33: SMS mappings (discardable `features/smsMappings`).
 * CREATE IF NOT EXISTS — safe if already present from a fresh install.
 */
async function migrateSmsMappingTables(db: AppDatabase): Promise<void> {
  for (const sql of getSmsMappingCreateStatements()) {
    await db.execAsync(sql);
  }
}

/**
 * v34: silent SMS Autofill retired. Drop leftover learning tables (the
 * feature folder is deleted); observations are discarded by plan, and
 * `features/smsMappings` is the only SMS labeller. DROP IF EXISTS — safe
 * on devices that never created them.
 */
async function migrateDropSmsAutofillTables(db: AppDatabase): Promise<void> {
  await db.execAsync('DROP TABLE IF EXISTS sms_autofill_observations');
  await db.execAsync('DROP TABLE IF EXISTS sms_autofill_settings');
}

/**
 * v35: payee SMS aliases (discardable `features/smsPayeeAliases`).
 * CREATE IF NOT EXISTS — safe if already present from a fresh install.
 */
async function migratePayeeAliasTables(db: AppDatabase): Promise<void> {
  for (const sql of getPayeeAliasCreateStatements()) {
    await db.execAsync(sql);
  }
}

/**
 * v38: minimum balance floor on non-card accounts (header Remaining line).
 * Idempotent ADD COLUMN, nullable — every existing row reads as blank
 * (no floor). No backfill, no wipe.
 */
async function migrateMinimumBalanceColumn(db: AppDatabase): Promise<void> {
  const cols = await tableColumnsLocal(db, 'accounts');
  if (!cols.includes('minimum_balance_minor')) {
    await db.execAsync(
      `ALTER TABLE accounts ADD COLUMN minimum_balance_minor INTEGER`,
    );
  }
}

/**
 * v37: bank check days. CREATE IF NOT EXISTS — safe if a fresh install
 * already created the table. Does not rewrite transactions.
 */
async function migrateBankCheckDays(db: AppDatabase): Promise<void> {
  for (const sql of getBankCheckDayCreateStatements()) {
    await db.execAsync(sql);
  }
}

/**
 * v36: reward point value per account + transaction snapshot column
 * (discardable `features/rewardConversion`). Idempotent ADD COLUMN with
 * DEFAULT 100 — identity for every existing row. No backfill, no wipe.
 */
async function migrateRewardPointValueColumns(db: AppDatabase): Promise<void> {
  for (const table of ['accounts', 'transactions'] as const) {
    const cols = await tableColumnsLocal(db, table);
    if (!cols.includes('reward_point_value_paise')) {
      await db.execAsync(
        `ALTER TABLE ${table} ADD COLUMN reward_point_value_paise INTEGER NOT NULL DEFAULT 100`,
      );
    }
  }
}

/**
 * v31: one recurring post per template + scheduled date.
 * CREATE UNIQUE INDEX IF NOT EXISTS — safe if already present from a fresh install.
 */
async function migrateRecurringOccurrenceUniqueIndex(
  db: AppDatabase,
): Promise<void> {
  await db.execAsync(
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_transactions_recurring_occurrence
     ON transactions(user_id, recurring_template_id, transaction_date)
     WHERE status = 'recurring' AND recurring_template_id IS NOT NULL`,
  );
}

/**
 * v30: distinguish blank cashback % from explicit 0%.
 * Idempotent ADD COLUMN; existing percent > 0 rows are marked set.
 */
async function migrateCashbackRateSetColumns(db: AppDatabase): Promise<void> {
  for (const table of ['transactions', 'recurring_templates'] as const) {
    const cols = await tableColumnsLocal(db, table);
    if (!cols.includes('cashback_rate_set')) {
      await db.execAsync(
        `ALTER TABLE ${table} ADD COLUMN cashback_rate_set INTEGER NOT NULL DEFAULT 0`,
      );
    }
    await db.runAsync(
      `UPDATE ${table} SET cashback_rate_set = 1 WHERE cashback_percent_bp > 0`,
    );
  }
}

/**
 * v21/v22: SMS Helper parsing + live notification toggles (default Off).
 * Idempotent — safe when CREATE TABLE already included the columns.
 */
async function migrateSmsHelperFeatureToggleColumns(
  db: AppDatabase,
): Promise<void> {
  const cols = await tableColumnsLocal(db, 'sms_helper_settings');
  if (!cols.includes('parsing_enabled')) {
    await db.execAsync(
      `ALTER TABLE sms_helper_settings ADD COLUMN parsing_enabled INTEGER NOT NULL DEFAULT 0`,
    );
  }
  if (!cols.includes('live_notifications_enabled')) {
    await db.execAsync(
      `ALTER TABLE sms_helper_settings ADD COLUMN live_notifications_enabled INTEGER NOT NULL DEFAULT 0`,
    );
  }
}

/**
 * v17: speed master delete impact counts + category reassignment UPDATEs.
 * Without these, COUNT/UPDATE by category_id scans the whole ledger.
 */
async function migrateToV17TransactionMasterIndexes(
  db: AppDatabase,
): Promise<void> {
  await db.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_transactions_user_category
      ON transactions(user_id, category_id);
    CREATE INDEX IF NOT EXISTS idx_transactions_user_subcategory
      ON transactions(user_id, subcategory_id);
    CREATE INDEX IF NOT EXISTS idx_transactions_user_payee
      ON transactions(user_id, payee_id);
    CREATE INDEX IF NOT EXISTS idx_transactions_user_payment_mode
      ON transactions(user_id, payment_mode_id);
  `);
}

/**
 * v9: partial unique indexes for Account-wise master scope (ticket 06).
 * Index names keep `_individual` suffix for installs that already applied v9.
 */
async function migrateToV9AccountWiseMasterIndexes(
  db: AppDatabase,
): Promise<void> {
  await db.execAsync(`
    CREATE UNIQUE INDEX IF NOT EXISTS idx_categories_user_kind_name_individual
      ON categories(user_id, account_id, kind, lower(name)) WHERE account_id IS NOT NULL;
    CREATE UNIQUE INDEX IF NOT EXISTS idx_subcategories_parent_name_individual
      ON subcategories(user_id, category_id, account_id, lower(name)) WHERE account_id IS NOT NULL;
    CREATE UNIQUE INDEX IF NOT EXISTS idx_payment_modes_user_name_individual
      ON payment_modes(user_id, account_id, lower(name)) WHERE account_id IS NOT NULL;
    CREATE UNIQUE INDEX IF NOT EXISTS idx_tags_user_name_individual
      ON tags(user_id, account_id, lower(name)) WHERE account_id IS NOT NULL;
    CREATE UNIQUE INDEX IF NOT EXISTS idx_payees_user_name_individual
      ON payees(user_id, account_id, lower(name)) WHERE account_id IS NOT NULL;
    CREATE UNIQUE INDEX IF NOT EXISTS idx_cashback_rates_user_bp_individual
      ON cashback_rates(user_id, account_id, percent_bp) WHERE account_id IS NOT NULL;
  `);
}

/**
 * v10: rename stored scope `individual` → `account_wise` (UI: Account-wise).
 * Rebuilds CHECK so only global | account_wise remain valid.
 */
async function migrateToV10AccountWiseScopeValue(
  db: AppDatabase,
): Promise<void> {
  const exists = await db.getFirstAsync<{ name: string }>(
    `SELECT name FROM sqlite_master
     WHERE type = 'table' AND name = 'master_scope_settings'`,
  );
  if (!exists) return;

  await db.execAsync(`
    CREATE TABLE master_scope_settings_v10 (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL REFERENCES user_profile(id),
      master_type TEXT NOT NULL
        CHECK (master_type IN (
          'category', 'subcategory', 'payment_mode', 'tag', 'payee', 'cashback_rate'
        )),
      scope TEXT NOT NULL CHECK (scope IN ('global', 'account_wise')),
      updated_at TEXT NOT NULL,
      UNIQUE (user_id, master_type)
    );
    INSERT INTO master_scope_settings_v10 (id, user_id, master_type, scope, updated_at)
    SELECT
      id,
      user_id,
      master_type,
      CASE WHEN scope = 'individual' THEN 'account_wise' ELSE scope END,
      updated_at
    FROM master_scope_settings;
    DROP TABLE master_scope_settings;
    ALTER TABLE master_scope_settings_v10 RENAME TO master_scope_settings;
  `);
}

/**
 * v7: cashback_rates master + cashback_rate scope row.
 * Rebuilds master_scope_settings CHECK to allow the new master_type.
 */
async function migrateToV7CashbackRates(db: AppDatabase): Promise<void> {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS cashback_rates (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL REFERENCES user_profile(id),
      percent_bp INTEGER NOT NULL
        CHECK (percent_bp >= 0 AND percent_bp <= 100000),
      account_id TEXT REFERENCES accounts(id),
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);
  await db.execAsync(
    `CREATE INDEX IF NOT EXISTS idx_cashback_rates_user ON cashback_rates(user_id)`,
  );
  await db.execAsync(
    `CREATE INDEX IF NOT EXISTS idx_cashback_rates_user_account
      ON cashback_rates(user_id, account_id)`,
  );
  await db.execAsync(
    `CREATE INDEX IF NOT EXISTS idx_cashback_rates_user_sort
      ON cashback_rates(user_id, sort_order, percent_bp)`,
  );
  await db.execAsync(
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_cashback_rates_user_bp_global
      ON cashback_rates(user_id, percent_bp) WHERE account_id IS NULL`,
  );

  // Expand master_type CHECK (SQLite cannot ALTER CHECK in place).
  const scopeSql = await db.getFirstAsync<{ sql: string }>(
    `SELECT sql FROM sqlite_master
     WHERE type = 'table' AND name = 'master_scope_settings'`,
  );
  if (scopeSql?.sql && !scopeSql.sql.includes('cashback_rate')) {
    await db.execAsync('PRAGMA foreign_keys = OFF;');
    await db.execAsync(`
      CREATE TABLE master_scope_settings_v7 (
        id TEXT PRIMARY KEY NOT NULL,
        user_id TEXT NOT NULL REFERENCES user_profile(id),
        master_type TEXT NOT NULL
          CHECK (master_type IN (
            'category', 'subcategory', 'payment_mode', 'tag', 'payee', 'cashback_rate'
          )),
        scope TEXT NOT NULL CHECK (scope IN ('global', 'account_wise')),
        updated_at TEXT NOT NULL,
        UNIQUE (user_id, master_type)
      );
    `);
    await db.execAsync(`
      INSERT INTO master_scope_settings_v7 (id, user_id, master_type, scope, updated_at)
      SELECT id, user_id, master_type, scope, updated_at FROM master_scope_settings;
    `);
    await db.execAsync('DROP TABLE master_scope_settings;');
    await db.execAsync(
      'ALTER TABLE master_scope_settings_v7 RENAME TO master_scope_settings;',
    );
    await db.execAsync('PRAGMA foreign_keys = ON;');
  }

  const users = await db.getAllAsync<{ id: string }>(
    'SELECT id FROM user_profile',
  );
  const now = new Date().toISOString();
  for (const user of users) {
    const existing = await db.getFirstAsync<{ id: string }>(
      `SELECT id FROM master_scope_settings
       WHERE user_id = ? AND master_type = 'cashback_rate'`,
      user.id,
    );
    if (!existing) {
      await db.runAsync(
        `INSERT INTO master_scope_settings (id, user_id, master_type, scope, updated_at)
         VALUES (?, ?, 'cashback_rate', 'global', ?)`,
        newId(),
        user.id,
        now,
      );
    }
    await ensureStarterMasters(db, user.id);
  }
}

/**
 * v5: sort_order on master tables + unique name indexes (Global scope).
 * Backfills dense order for existing rows; seeds starters for existing users.
 */
async function migrateToV5MasterSortOrder(db: AppDatabase): Promise<void> {
  const masterTables: {
    table: string;
    hasIcon?: boolean;
  }[] = [
    { table: 'categories', hasIcon: true },
    { table: 'subcategories' },
    { table: 'payment_modes', hasIcon: true },
    { table: 'tags' },
    { table: 'payees' },
  ];

  for (const { table } of masterTables) {
    const cols = await tableColumnsLocal(db, table);
    if (!cols.includes('sort_order')) {
      await db.execAsync(
        `ALTER TABLE ${table} ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0`,
      );
    }
  }

  // Dense renumber per user (and per parent for subcategories / kind for categories).
  const users = await db.getAllAsync<{ id: string }>(
    'SELECT id FROM user_profile',
  );

  for (const user of users) {
    // Categories: renumber within kind
    for (const kind of ['expense', 'income'] as const) {
      const cats = await db.getAllAsync<{ id: string }>(
        `SELECT id FROM categories
         WHERE user_id = ? AND kind = ?
         ORDER BY sort_order ASC, lower(name) ASC`,
        user.id,
        kind,
      );
      for (let i = 0; i < cats.length; i++) {
        await db.runAsync(
          `UPDATE categories SET sort_order = ? WHERE id = ?`,
          i,
          cats[i].id,
        );
      }
    }

    // Subcategories: renumber within parent
    const parents = await db.getAllAsync<{ id: string }>(
      `SELECT id FROM categories WHERE user_id = ?`,
      user.id,
    );
    for (const parent of parents) {
      const subs = await db.getAllAsync<{ id: string }>(
        `SELECT id FROM subcategories
         WHERE user_id = ? AND category_id = ?
         ORDER BY sort_order ASC, lower(name) ASC`,
        user.id,
        parent.id,
      );
      for (let i = 0; i < subs.length; i++) {
        await db.runAsync(
          `UPDATE subcategories SET sort_order = ? WHERE id = ?`,
          i,
          subs[i].id,
        );
      }
    }

    for (const table of ['payment_modes', 'tags', 'payees'] as const) {
      const rows = await db.getAllAsync<{ id: string }>(
        `SELECT id FROM ${table}
         WHERE user_id = ?
         ORDER BY sort_order ASC, lower(name) ASC`,
        user.id,
      );
      for (let i = 0; i < rows.length; i++) {
        await db.runAsync(
          `UPDATE ${table} SET sort_order = ? WHERE id = ?`,
          i,
          rows[i].id,
        );
      }
    }
  }

  // Indexes (CREATE IF NOT EXISTS — safe on fresh installs that already have them).
  await db.execAsync(
    `CREATE INDEX IF NOT EXISTS idx_categories_user_sort
      ON categories(user_id, sort_order, name)`,
  );
  await db.execAsync(
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_categories_user_kind_name_global
      ON categories(user_id, kind, lower(name)) WHERE account_id IS NULL`,
  );
  await db.execAsync(
    `CREATE INDEX IF NOT EXISTS idx_subcategories_parent_sort
      ON subcategories(category_id, sort_order, name)`,
  );
  await db.execAsync(
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_subcategories_parent_name_global
      ON subcategories(user_id, category_id, lower(name)) WHERE account_id IS NULL`,
  );
  await db.execAsync(
    `CREATE INDEX IF NOT EXISTS idx_payment_modes_user_sort
      ON payment_modes(user_id, sort_order, name)`,
  );
  await db.execAsync(
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_payment_modes_user_name_global
      ON payment_modes(user_id, lower(name)) WHERE account_id IS NULL`,
  );
  await db.execAsync(
    `CREATE INDEX IF NOT EXISTS idx_tags_user_sort
      ON tags(user_id, sort_order, name)`,
  );
  await db.execAsync(
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_tags_user_name_global
      ON tags(user_id, lower(name)) WHERE account_id IS NULL`,
  );
  await db.execAsync(
    `CREATE INDEX IF NOT EXISTS idx_payees_user_sort
      ON payees(user_id, sort_order, name)`,
  );
  await db.execAsync(
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_payees_user_name_global
      ON payees(user_id, lower(name)) WHERE account_id IS NULL`,
  );

  for (const user of users) {
    await ensureStarterMasters(db, user.id);
  }
}

/**
 * v6: icon columns on subcategories + payees; map legacy Ionicons keys → emoji.
 */
async function migrateToV6MasterEmojiIcons(db: AppDatabase): Promise<void> {
  for (const table of ['subcategories', 'payees'] as const) {
    const cols = await tableColumnsLocal(db, table);
    if (!cols.includes('icon')) {
      await db.execAsync(`ALTER TABLE ${table} ADD COLUMN icon TEXT`);
    }
  }

  // Legacy starter Ionicons keys → emoji (same map as domain/masters masterEmoji).
  const legacy: [string, string][] = [
    ['restaurant-outline', '🍔'],
    ['car-outline', '🚗'],
    ['home-outline', '🏠'],
    ['cart-outline', '🛒'],
    ['receipt-outline', '🧾'],
    ['medkit-outline', '🏥'],
    ['film-outline', '🎬'],
    ['cash-outline', '💵'],
    ['briefcase-outline', '👔'],
    ['trending-up-outline', '📈'],
    ['phone-portrait-outline', '📱'],
    ['card-outline', '💳'],
    ['globe-outline', '🏦'],
    ['wallet-outline', '👛'],
  ];
  for (const table of ['categories', 'payment_modes'] as const) {
    for (const [key, emoji] of legacy) {
      await db.runAsync(
        `UPDATE ${table} SET icon = ? WHERE icon = ?`,
        emoji,
        key,
      );
    }
  }
}

/**
 * v4: account_types table; accounts.type free-text nullable (no enum CHECK).
 * Migrates legacy codes bank/cash/wallet/credit_card → display names.
 */
async function migrateToV4AccountTypes(db: AppDatabase): Promise<void> {
  // Fresh installs already have the new DDL from CREATE IF NOT EXISTS.
  // Existing DBs may still have the enum CHECK on accounts.type — rebuild table.
  const tables = await db.getAllAsync<{ name: string }>(
    `SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'accounts'`,
  );
  if (tables.length === 0) return;

  const createSql = await db.getFirstAsync<{ sql: string }>(
    `SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'accounts'`,
  );
  const needsRebuild =
    createSql?.sql?.includes("CHECK (type IN") ||
    createSql?.sql?.includes('type TEXT NOT NULL') === true;

  if (needsRebuild) {
    await db.execAsync('PRAGMA foreign_keys = OFF;');
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS accounts_v4 (
        id TEXT PRIMARY KEY NOT NULL,
        user_id TEXT NOT NULL REFERENCES user_profile(id),
        name TEXT NOT NULL,
        type TEXT,
        opening_balance_minor INTEGER NOT NULL,
        opening_as_of_date TEXT NOT NULL,
        credit_limit_minor INTEGER,
        billing_cycle_day INTEGER CHECK (billing_cycle_day IS NULL OR billing_cycle_day BETWEEN 1 AND 31),
        payment_due_day INTEGER CHECK (payment_due_day IS NULL OR payment_due_day BETWEEN 1 AND 45),
        color_hex TEXT,
        icon TEXT,
        sort_order INTEGER,
        is_archived INTEGER NOT NULL DEFAULT 0 CHECK (is_archived IN (0, 1)),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `);

    const rows = await db.getAllAsync<Record<string, unknown>>(
      'SELECT * FROM accounts',
    );
    for (const r of rows) {
      const rawType = r.type == null ? null : String(r.type);
      const mapped =
        rawType == null
          ? null
          : (LEGACY_ACCOUNT_TYPE_CODES[rawType] ?? rawType);
      await db.runAsync(
        `INSERT INTO accounts_v4 (
          id, user_id, name, type,
          opening_balance_minor, opening_as_of_date,
          credit_limit_minor, billing_cycle_day, payment_due_day,
          color_hex, icon, sort_order, is_archived, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        r.id as string,
        r.user_id as string,
        r.name as string,
        mapped,
        r.opening_balance_minor as number,
        r.opening_as_of_date as string,
        (r.credit_limit_minor as number | null) ?? null,
        (r.billing_cycle_day as number | null) ?? null,
        (r.payment_due_day as number | null) ?? null,
        (r.color_hex as string | null) ?? null,
        (r.icon as string | null) ?? null,
        (r.sort_order as number | null) ?? null,
        r.is_archived as number,
        r.created_at as string,
        r.updated_at as string,
      );
    }

    await db.execAsync('DROP TABLE accounts;');
    await db.execAsync('ALTER TABLE accounts_v4 RENAME TO accounts;');
    await db.execAsync(
      'CREATE INDEX IF NOT EXISTS idx_accounts_user ON accounts(user_id);',
    );
    await db.execAsync(
      'CREATE UNIQUE INDEX IF NOT EXISTS idx_accounts_user_name ON accounts(user_id, lower(name));',
    );
    await db.execAsync('PRAGMA foreign_keys = ON;');
  } else {
    // Already free-text type column — still map any leftover legacy codes.
    for (const [code, name] of Object.entries(LEGACY_ACCOUNT_TYPE_CODES)) {
      await db.runAsync(
        `UPDATE accounts SET type = ? WHERE type = ?`,
        name,
        code,
      );
    }
  }

  // Seed system types for every existing profile.
  const users = await db.getAllAsync<{ id: string }>(
    'SELECT id FROM user_profile',
  );
  for (const user of users) {
    await ensureSystemAccountTypes(db, user.id);
  }
}

/**
 * Create all §27 tables/indexes if missing and apply versioned migrations.
 * Safe to call on every launch (CREATE IF NOT EXISTS).
 */
export async function applySchema(db: AppDatabase): Promise<void> {
  await db.execAsync('PRAGMA foreign_keys = ON;');

  for (const sql of getCreateStatements()) {
    await db.execAsync(sql);
  }

  await runMigrations(db);
}

export async function ensureSeeded(
  db: AppDatabase,
  dataMode: DataMode,
): Promise<{ userId: string; seeded: boolean }> {
  const existing = await db.getFirstAsync<{ id: string; data_mode: string }>(
    'SELECT id, data_mode FROM user_profile LIMIT 1',
  );

  if (existing) {
    if (existing.data_mode !== dataMode) {
      await db.runAsync(
        'UPDATE user_profile SET data_mode = ?, updated_at = ? WHERE id = ?',
        dataMode,
        new Date().toISOString(),
        existing.id,
      );
    }
    // Existing profiles (including pre-03b / pre-04) get system seeds if missing.
    await ensureSystemAccountTypes(db, existing.id);
    await ensureStarterMasters(db, existing.id);
    await ensureSmsHelperStore(db, existing.id);
    return { userId: existing.id, seeded: false };
  }

  const plan = buildSeedPlan(dataMode);
  await runDbWrite(async () => {
    await withDbTransaction(db, async () => {
      for (const step of plan.statements) {
        await db.runAsync(step.sql, ...step.params);
      }
    });
  });

  await ensureSmsHelperStore(db, plan.userId);
  return { userId: plan.userId, seeded: true };
}

/**
 * Open DB, create §27 tables if needed, seed profile/scopes/Others when empty.
 * Call after onboarding mode is known.
 */
export async function initializeLocalDatabase(dataMode: DataMode): Promise<{
  db: AppDatabase;
  userId: string;
  seeded: boolean;
}> {
  const db = await openAppDatabase();
  await applySchema(db);
  const { userId, seeded } = await ensureSeeded(db, dataMode);
  return { db, userId, seeded };
}

export async function listTables(db: AppDatabase): Promise<string[]> {
  const rows = await db.getAllAsync<{ name: string }>(
    `SELECT name FROM sqlite_master
     WHERE type = 'table' AND name NOT LIKE 'sqlite_%'
     ORDER BY name`,
  );
  return rows.map((r) => r.name);
}

export async function tableColumns(
  db: AppDatabase,
  table: string,
): Promise<string[]> {
  return tableColumnsLocal(db, table);
}
