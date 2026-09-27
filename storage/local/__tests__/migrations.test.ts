/**
 * Incremental migrations in applySchema — data-rewriting versions only
 * (v4 type codes, v5 sort_order, v6 icon keys, v10 scope label, v19 card
 * opening, v30 cashback_rate_set). In-memory SQL stand-in; proves the
 * rewrite, not SQLite ALTER / FK syntax.
 */

import { applySchema, type AppDatabase } from '../db';
import { SCHEMA_VERSION } from '../schema';

type Row = Record<string, unknown>;

function pragmaTableName(sql: string): string | null {
  const m = sql.match(/PRAGMA table_info\((\w+)\)/i);
  return m?.[1] ?? null;
}

function bindParams(params: unknown[]): unknown[] {
  if (params.length === 1 && Array.isArray(params[0])) {
    return params[0] as unknown[];
  }
  return params;
}

function createMigrationDb(args: {
  version: number;
  columns: Record<string, string[]>;
  accounts?: Row[];
  accountTypes?: Row[];
  transactions?: Row[];
  recurringTemplates?: Row[];
  userProfiles?: Row[];
  categories?: Row[];
  subcategories?: Row[];
  paymentModes?: Row[];
  tags?: Row[];
  payees?: Row[];
  masterScopeSettings?: Row[];
  throwOnSql?: (sql: string) => boolean;
}) {
  const columns: Record<string, string[]> = { ...args.columns };
  const accounts = (args.accounts ?? []).map((r) => ({ ...r }));
  const accountTypes = (args.accountTypes ?? []).map((r) => ({ ...r }));
  const transactions = (args.transactions ?? []).map((r) => ({ ...r }));
  const recurringTemplates = (args.recurringTemplates ?? []).map((r) => ({
    ...r,
  }));
  const userProfiles = (args.userProfiles ?? []).map((r) => ({ ...r }));
  const categories = (args.categories ?? []).map((r) => ({ ...r }));
  const subcategories = (args.subcategories ?? []).map((r) => ({ ...r }));
  const paymentModes = (args.paymentModes ?? []).map((r) => ({ ...r }));
  const tags = (args.tags ?? []).map((r) => ({ ...r }));
  const payees = (args.payees ?? []).map((r) => ({ ...r }));
  const masterScopeSettings = (args.masterScopeSettings ?? []).map((r) => ({
    ...r,
  }));
  let version = args.version;
  const execSql: string[] = [];
  const stamps: number[] = [];
  let v19FlipCount = 0;

  const tableRows: Record<string, Row[]> = {
    accounts,
    account_types: accountTypes,
    transactions,
    recurring_templates: recurringTemplates,
    user_profile: userProfiles,
    categories,
    subcategories,
    payment_modes: paymentModes,
    tags,
    payees,
    master_scope_settings: masterScopeSettings,
  };

  const db = {
    async execAsync(sql: string): Promise<void> {
      if (args.throwOnSql?.(sql)) {
        throw new Error('injected migration failure');
      }
      execSql.push(sql);
      const add = sql.match(
        /ALTER TABLE (\w+) ADD COLUMN (\w+)/i,
      );
      if (add) {
        const table = add[1]!;
        const col = add[2]!;
        columns[table] = [...(columns[table] ?? []), col];
        // Real SQLite fills existing rows with the column DEFAULT.
        const defaultMatch = sql.match(/DEFAULT (\d+)/i);
        const fill = defaultMatch ? Number(defaultMatch[1]) : 0;
        const rows = tableRows[table];
        if (rows) {
          for (const row of rows) {
            if (!(col in row)) row[col] = fill;
          }
        }
      }
      if (sql.includes('opening_balance_minor = -opening_balance_minor')) {
        v19FlipCount += 1;
        for (const account of accounts) {
          const typeRow = accountTypes.find(
            (t) =>
              t.user_id === account.user_id && t.name === account.type,
          );
          if (typeRow?.is_credit_card === 1) {
            account.opening_balance_minor =
              -Number(account.opening_balance_minor);
          }
        }
      }
      if (sql.includes("WHEN scope = 'individual' THEN 'account_wise'")) {
        for (const row of masterScopeSettings) {
          if (row.scope === 'individual') row.scope = 'account_wise';
        }
      }
    },
    async getFirstAsync<T>(sql: string): Promise<T | null> {
      if (sql.includes('FROM schema_migrations')) {
        return { version } as T;
      }
      if (sql.includes('COUNT(*)')) {
        return { c: userProfiles.length > 0 ? 1 : 0 } as T;
      }
      if (
        sql.includes('sqlite_master') &&
        sql.includes("name = 'accounts'") &&
        sql.includes('SELECT sql')
      ) {
        return {
          sql: 'CREATE TABLE accounts (id TEXT PRIMARY KEY, type TEXT)',
        } as T;
      }
      if (sql.includes('sqlite_master') && sql.includes('master_scope_settings')) {
        if (masterScopeSettings.length === 0) return null;
        if (sql.includes('SELECT sql')) {
          return {
            sql: "CREATE TABLE master_scope_settings (master_type TEXT CHECK (master_type IN ('cashback_rate')))",
          } as T;
        }
        return { name: 'master_scope_settings' } as T;
      }
      if (
        userProfiles.length > 0 &&
        sql.includes('FROM categories') &&
        sql.includes('is_system = 1')
      ) {
        return {
          id: 'cat-others',
          user_id: userProfiles[0]!.id,
          name: 'Others',
          kind: 'expense',
          account_id: null,
          is_system: 1,
          is_investment: 0,
          icon: '🔤',
          sort_order: 0,
        } as T;
      }
      if (
        userProfiles.length > 0 &&
        sql.includes('master_scope_settings') &&
        sql.includes('cashback_rate')
      ) {
        return { id: 'scope-cb' } as T;
      }
      return null;
    },
    async getAllAsync<T>(sql: string, ...params: unknown[]): Promise<T[]> {
      const bind = bindParams(params);
      const pragma = pragmaTableName(sql);
      if (pragma) {
        return (columns[pragma] ?? []).map((name) => ({ name })) as T[];
      }
      if (sql.includes('sqlite_master') && sql.includes("name = 'accounts'")) {
        return [{ name: 'accounts' }] as T[];
      }
      if (sql.includes('FROM user_profile')) {
        return userProfiles as T[];
      }
      if (sql.includes('FROM categories') && sql.includes('AND kind')) {
        const userId = bind[0];
        const kind = bind[1];
        return categories
          .filter((c) => c.user_id === userId && c.kind === kind)
          .sort((a, b) => {
            const order = Number(a.sort_order) - Number(b.sort_order);
            if (order !== 0) return order;
            return String(a.name).localeCompare(String(b.name), undefined, {
              sensitivity: 'base',
            });
          }) as T[];
      }
      if (sql.includes('FROM categories')) {
        const userId = bind[0];
        return categories.filter((c) => c.user_id === userId) as T[];
      }
      if (sql.includes('FROM subcategories')) {
        const userId = bind[0];
        const parentId = bind[1];
        return subcategories
          .filter(
            (s) => s.user_id === userId && s.category_id === parentId,
          )
          .sort((a, b) => Number(a.sort_order) - Number(b.sort_order)) as T[];
      }
      if (sql.includes('FROM payment_modes')) {
        return paymentModes.filter((r) => r.user_id === bind[0]) as T[];
      }
      if (sql.includes('FROM tags') && !sql.includes('transaction_tags')) {
        return tags.filter((r) => r.user_id === bind[0]) as T[];
      }
      if (sql.includes('FROM payees')) {
        return payees.filter((r) => r.user_id === bind[0]) as T[];
      }
      if (sql.includes('SELECT * FROM accounts')) {
        return accounts as T[];
      }
      return [] as T[];
    },
    async runAsync(sql: string, ...params: unknown[]) {
      const bind = bindParams(params);
      if (
        sql.includes('cashback_rate_set = 1') &&
        sql.includes('cashback_percent_bp > 0')
      ) {
        const table = sql.includes('UPDATE transactions')
          ? transactions
          : recurringTemplates;
        let changes = 0;
        for (const row of table) {
          if (Number(row.cashback_percent_bp) > 0) {
            row.cashback_rate_set = 1;
            changes += 1;
          }
        }
        return { changes, lastInsertRowId: 0 };
      }
      if (sql.includes('INSERT OR REPLACE INTO schema_migrations')) {
        version = bind[0] as number;
        stamps.push(version);
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.includes('UPDATE accounts SET type = ? WHERE type = ?')) {
        const name = bind[0];
        const code = bind[1];
        for (const account of accounts) {
          if (account.type === code) account.type = name;
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.includes('SET icon = ? WHERE icon = ?')) {
        const emoji = bind[0];
        const key = bind[1];
        const table = sql.includes('UPDATE categories')
          ? categories
          : paymentModes;
        for (const row of table) {
          if (row.icon === key) row.icon = emoji;
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.includes('SET sort_order = ? WHERE id = ?')) {
        const order = bind[0];
        const id = bind[1];
        for (const table of [
          categories,
          subcategories,
          paymentModes,
          tags,
          payees,
        ]) {
          const row = table.find((r) => r.id === id);
          if (row) row.sort_order = order;
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      return { changes: 0, lastInsertRowId: 0 };
    },
    isInTransactionSync() {
      return false;
    },
  };

  return {
    db: db as unknown as AppDatabase,
    accounts,
    transactions,
    recurringTemplates,
    categories,
    paymentModes,
    masterScopeSettings,
    execSql,
    stamps,
    v19FlipCount: () => v19FlipCount,
    currentVersion: () => version,
  };
}

const CURRENT_PROFILE_COLS = [
  'id',
  'date_display_format',
  'amount_display_format',
  'time_display_format',
  'home_period_anchor',
  'group_accounts_by_type',
  'card_payment_reminder_enabled',
  'card_payment_reminder_time',
];

const CURRENT_TX_COLS = [
  'id',
  'cashback_percent_bp',
  'cashback_rate_set',
];

const CURRENT_RECURRING_COLS = [
  'id',
  'skip_dates',
  'transaction_time',
  'cashback_percent_bp',
  'cashback_rate_set',
];

describe('applySchema migrations', () => {
  it('v19 flips credit-card openings to cash-flow (debt negative) and leaves banks', async () => {
    const { db, accounts, currentVersion } = createMigrationDb({
      version: 18,
      columns: {
        user_profile: CURRENT_PROFILE_COLS,
        categories: ['id', 'is_investment'],
        sms_helper_settings: [
          'parsing_enabled',
          'live_notifications_enabled',
        ],
        recurring_templates: CURRENT_RECURRING_COLS,
        transactions: CURRENT_TX_COLS,
      },
      accountTypes: [
        { user_id: 'u1', name: 'Bank', is_credit_card: 0 },
        { user_id: 'u1', name: 'Credit card', is_credit_card: 1 },
      ],
      accounts: [
        {
          user_id: 'u1',
          type: 'Bank',
          opening_balance_minor: 10_000,
        },
        {
          user_id: 'u1',
          type: 'Credit card',
          opening_balance_minor: 12_000,
        },
      ],
    });

    await applySchema(db);

    expect(accounts[0]!.opening_balance_minor).toBe(10_000);
    expect(accounts[1]!.opening_balance_minor).toBe(-12_000);
    expect(currentVersion()).toBe(SCHEMA_VERSION);
  });

  it('stamps schema_migrations after each step (not only at SCHEMA_VERSION)', async () => {
    const { db, stamps, currentVersion } = createMigrationDb({
      version: 18,
      columns: {
        user_profile: CURRENT_PROFILE_COLS,
        categories: ['id', 'is_investment'],
        sms_helper_settings: [
          'parsing_enabled',
          'live_notifications_enabled',
        ],
        recurring_templates: CURRENT_RECURRING_COLS,
        transactions: CURRENT_TX_COLS,
      },
    });

    await applySchema(db);

    // v23–v24 (retired SMS autofill tables) are skipped; v34 drops leftovers.
    expect(stamps).toEqual([
      19, 20, 21, 22, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38,
    ]);
    expect(currentVersion()).toBe(SCHEMA_VERSION);
  });

  it('v34 drops the retired SMS autofill tables', async () => {
    const { db, execSql, currentVersion } = createMigrationDb({
      version: 33,
      columns: {
        user_profile: CURRENT_PROFILE_COLS,
      },
    });

    await applySchema(db);

    expect(
      execSql.some((sql) =>
        sql.includes('DROP TABLE IF EXISTS sms_autofill_observations'),
      ),
    ).toBe(true);
    expect(
      execSql.some((sql) =>
        sql.includes('DROP TABLE IF EXISTS sms_autofill_settings'),
      ),
    ).toBe(true);
    expect(currentVersion()).toBe(SCHEMA_VERSION);
  });

  it('does not re-run v19 when a later step throws after stamping', async () => {
    const fixture = {
      version: 18,
      columns: {
        user_profile: CURRENT_PROFILE_COLS,
        categories: ['id', 'is_investment'],
        sms_helper_settings: [
          'parsing_enabled',
          'live_notifications_enabled',
        ],
        recurring_templates: CURRENT_RECURRING_COLS,
        transactions: CURRENT_TX_COLS,
      },
      accountTypes: [
        { user_id: 'u1', name: 'Bank', is_credit_card: 0 },
        { user_id: 'u1', name: 'Credit card', is_credit_card: 1 },
      ],
      accounts: [
        {
          user_id: 'u1',
          type: 'Bank',
          opening_balance_minor: 10_000,
        },
        {
          user_id: 'u1',
          type: 'Credit card',
          opening_balance_minor: 12_000,
        },
      ],
    };
    let failV31 = true;
    let first!: ReturnType<typeof createMigrationDb>;
    first = createMigrationDb({
      ...fixture,
      throwOnSql: (sql) =>
        failV31 &&
        sql.includes('idx_transactions_recurring_occurrence') &&
        first.currentVersion() === 30,
    });

    await expect(applySchema(first.db)).rejects.toThrow(
      'injected migration failure',
    );
    expect(first.v19FlipCount()).toBe(1);
    expect(first.accounts[1]!.opening_balance_minor).toBe(-12_000);
    expect(first.currentVersion()).toBe(30);

    failV31 = false;
    const second = createMigrationDb({
      ...fixture,
      version: first.currentVersion(),
      accounts: first.accounts.map((r) => ({ ...r })),
      accountTypes: fixture.accountTypes,
    });
    await applySchema(second.db);

    expect(second.v19FlipCount()).toBe(0);
    expect(second.accounts[1]!.opening_balance_minor).toBe(-12_000);
    expect(second.currentVersion()).toBe(SCHEMA_VERSION);
  });

  it('v30 adds cashback_rate_set and marks only percent > 0 as set', async () => {
    const { db, transactions, recurringTemplates, execSql } =
      createMigrationDb({
        version: 29,
        columns: {
          user_profile: CURRENT_PROFILE_COLS,
          transactions: ['id', 'cashback_percent_bp'],
          recurring_templates: ['id', 'cashback_percent_bp'],
        },
        transactions: [
          { id: 'blank', cashback_percent_bp: 0, cashback_rate_set: 0 },
          { id: 'rated', cashback_percent_bp: 500, cashback_rate_set: 0 },
        ],
        recurringTemplates: [
          { id: 'tpl-0', cashback_percent_bp: 0, cashback_rate_set: 0 },
          { id: 'tpl-5', cashback_percent_bp: 175, cashback_rate_set: 0 },
        ],
      });

    await applySchema(db);

    expect(
      execSql.some((sql) =>
        sql.includes('ALTER TABLE transactions ADD COLUMN cashback_rate_set'),
      ),
    ).toBe(true);
    expect(
      execSql.some((sql) =>
        sql.includes(
          'ALTER TABLE recurring_templates ADD COLUMN cashback_rate_set',
        ),
      ),
    ).toBe(true);
    expect(transactions.find((t) => t.id === 'blank')!.cashback_rate_set).toBe(
      0,
    );
    expect(transactions.find((t) => t.id === 'rated')!.cashback_rate_set).toBe(
      1,
    );
    expect(
      recurringTemplates.find((t) => t.id === 'tpl-0')!.cashback_rate_set,
    ).toBe(0);
    expect(
      recurringTemplates.find((t) => t.id === 'tpl-5')!.cashback_rate_set,
    ).toBe(1);
  });

  it('v31 creates the recurring occurrence unique index', async () => {
    const { db, execSql, currentVersion } = createMigrationDb({
      version: 30,
      columns: {
        user_profile: CURRENT_PROFILE_COLS,
      },
    });

    await applySchema(db);

    expect(
      execSql.some((sql) =>
        sql.includes('idx_transactions_recurring_occurrence'),
      ),
    ).toBe(true);
    expect(currentVersion()).toBe(SCHEMA_VERSION);
  });

  it('v36 adds reward_point_value_paise to accounts and transactions (default 100)', async () => {
    const { db, execSql, currentVersion } = createMigrationDb({
      version: 35,
      columns: {
        user_profile: CURRENT_PROFILE_COLS,
        accounts: ['id', 'opening_balance_minor'],
        transactions: CURRENT_TX_COLS,
      },
    });

    await applySchema(db);

    expect(
      execSql.some((sql) =>
        sql.includes(
          'ALTER TABLE accounts ADD COLUMN reward_point_value_paise INTEGER NOT NULL DEFAULT 100',
        ),
      ),
    ).toBe(true);
    expect(
      execSql.some((sql) =>
        sql.includes(
          'ALTER TABLE transactions ADD COLUMN reward_point_value_paise INTEGER NOT NULL DEFAULT 100',
        ),
      ),
    ).toBe(true);
    expect(currentVersion()).toBe(SCHEMA_VERSION);
  });

  it('v36 leaves existing rows reading the neutral 100', async () => {
    const { db, accounts, transactions, currentVersion } = createMigrationDb({
      version: 35,
      columns: {
        user_profile: CURRENT_PROFILE_COLS,
        accounts: ['id', 'opening_balance_minor'],
        transactions: CURRENT_TX_COLS,
      },
      accounts: [{ id: 'a1', opening_balance_minor: 500 }],
      transactions: [
        { id: 't1', cashback_percent_bp: 0, cashback_rate_set: 0 },
      ],
    });

    await applySchema(db);

    expect(accounts[0]!.reward_point_value_paise).toBe(100);
    expect(transactions[0]!.reward_point_value_paise).toBe(100);
    expect(currentVersion()).toBe(SCHEMA_VERSION);
  });

  it('v36 is idempotent when the columns already exist', async () => {
    const { db, execSql, currentVersion } = createMigrationDb({
      version: 35,
      columns: {
        user_profile: CURRENT_PROFILE_COLS,
        accounts: ['id', 'reward_point_value_paise'],
        transactions: [...CURRENT_TX_COLS, 'reward_point_value_paise'],
      },
    });

    await applySchema(db);

    expect(
      execSql.some((sql) => sql.includes('ADD COLUMN reward_point_value_paise')),
    ).toBe(false);
    expect(currentVersion()).toBe(SCHEMA_VERSION);
  });

  it('v37 adds bank check days and leaves existing transactions', async () => {
    const { db, transactions, execSql, currentVersion } = createMigrationDb({
      version: 36,
      columns: {
        user_profile: CURRENT_PROFILE_COLS,
        transactions: CURRENT_TX_COLS,
      },
      transactions: [{ id: 't-keep', cashback_percent_bp: 0, is_reconciled: 1 }],
    });

    await applySchema(db);

    expect(
      execSql.some((sql) =>
        sql.includes('CREATE TABLE IF NOT EXISTS bank_check_days'),
      ),
    ).toBe(true);
    expect(transactions).toEqual([
      { id: 't-keep', cashback_percent_bp: 0, is_reconciled: 1 },
    ]);
    expect(currentVersion()).toBe(SCHEMA_VERSION);
  });

  it('v38 adds minimum_balance_minor to accounts (blank, no rewrite)', async () => {
    const { db, execSql, currentVersion } = createMigrationDb({
      version: 37,
      columns: {
        user_profile: CURRENT_PROFILE_COLS,
        accounts: ['id', 'opening_balance_minor'],
      },
    });

    await applySchema(db);

    expect(
      execSql.some((sql) =>
        sql.includes('ALTER TABLE accounts ADD COLUMN minimum_balance_minor'),
      ),
    ).toBe(true);
    expect(currentVersion()).toBe(SCHEMA_VERSION);
  });

  it('v38 is idempotent when the column already exists', async () => {
    const { db, execSql, currentVersion } = createMigrationDb({
      version: 37,
      columns: {
        user_profile: CURRENT_PROFILE_COLS,
        accounts: ['id', 'minimum_balance_minor'],
      },
    });

    await applySchema(db);

    expect(
      execSql.some((sql) =>
        sql.includes('ADD COLUMN minimum_balance_minor'),
      ),
    ).toBe(false);
    expect(currentVersion()).toBe(SCHEMA_VERSION);
  });

  it('v38 create is IF NOT EXISTS so a current database is not rebuilt', async () => {
    const { db, execSql, currentVersion } = createMigrationDb({
      version: 38,
      columns: {
        user_profile: CURRENT_PROFILE_COLS,
      },
    });

    await applySchema(db);

    const creates = execSql.filter(
      (sql) => sql.includes('bank_check_days') && sql.includes('CREATE'),
    );
    expect(creates.length).toBeGreaterThan(0);
    expect(creates.every((sql) => sql.includes('IF NOT EXISTS'))).toBe(true);
    expect(currentVersion()).toBe(38);
  });

  it('v4 maps leftover account type codes and leaves custom names', async () => {
    const { db, accounts } = createMigrationDb({
      version: 3,
      columns: {
        user_profile: CURRENT_PROFILE_COLS,
        categories: ['id', 'is_investment'],
        sms_helper_settings: [
          'parsing_enabled',
          'live_notifications_enabled',
        ],
        recurring_templates: CURRENT_RECURRING_COLS,
        transactions: CURRENT_TX_COLS,
      },
      accounts: [
        { user_id: 'u1', type: 'bank', opening_balance_minor: 10_000 },
        { user_id: 'u1', type: 'credit_card', opening_balance_minor: 12_000 },
        { user_id: 'u1', type: 'Savings', opening_balance_minor: 1 },
      ],
    });

    await applySchema(db);

    expect(accounts[0]!.type).toBe('Bank');
    expect(accounts[1]!.type).toBe('Credit card');
    expect(accounts[2]!.type).toBe('Savings');
  });

  it('v5 densely renumbers master sort_order within kind', async () => {
    const { db, categories } = createMigrationDb({
      version: 4,
      columns: {
        user_profile: CURRENT_PROFILE_COLS,
        categories: ['id', 'is_investment', 'sort_order'],
        subcategories: ['id', 'sort_order'],
        payment_modes: ['id', 'sort_order'],
        tags: ['id', 'sort_order'],
        payees: ['id', 'sort_order'],
        sms_helper_settings: [
          'parsing_enabled',
          'live_notifications_enabled',
        ],
        recurring_templates: CURRENT_RECURRING_COLS,
        transactions: CURRENT_TX_COLS,
      },
      userProfiles: [{ id: 'u1' }],
      accountTypes: [{ user_id: 'u1', name: 'Bank', is_credit_card: 0 }],
      categories: [
        {
          id: 'cat-z',
          user_id: 'u1',
          name: 'Zebra',
          kind: 'expense',
          sort_order: 99,
          is_system: 0,
          account_id: null,
        },
        {
          id: 'cat-a',
          user_id: 'u1',
          name: 'Apple',
          kind: 'expense',
          sort_order: 5,
          is_system: 0,
          account_id: null,
        },
        {
          id: 'cat-inc',
          user_id: 'u1',
          name: 'Salary',
          kind: 'income',
          sort_order: 3,
          is_system: 0,
          account_id: null,
        },
      ],
      paymentModes: [
        { id: 'mode-1', user_id: 'u1', name: 'UPI', sort_order: 8 },
      ],
    });

    await applySchema(db);

    expect(categories.find((c) => c.id === 'cat-a')!.sort_order).toBe(0);
    expect(categories.find((c) => c.id === 'cat-z')!.sort_order).toBe(1);
    expect(categories.find((c) => c.id === 'cat-inc')!.sort_order).toBe(0);
  });

  it('v6 rewrites legacy Ionicons keys to emoji', async () => {
    const { db, categories, paymentModes } = createMigrationDb({
      version: 5,
      columns: {
        user_profile: CURRENT_PROFILE_COLS,
        categories: ['id', 'is_investment', 'icon'],
        subcategories: ['id', 'icon'],
        payees: ['id', 'icon'],
        sms_helper_settings: [
          'parsing_enabled',
          'live_notifications_enabled',
        ],
        recurring_templates: CURRENT_RECURRING_COLS,
        transactions: CURRENT_TX_COLS,
      },
      categories: [
        { id: 'cat-food', icon: 'restaurant-outline' },
        { id: 'cat-keep', icon: '🍔' },
      ],
      paymentModes: [{ id: 'mode-card', icon: 'card-outline' }],
    });

    await applySchema(db);

    expect(categories.find((c) => c.id === 'cat-food')!.icon).toBe('🍔');
    expect(categories.find((c) => c.id === 'cat-keep')!.icon).toBe('🍔');
    expect(paymentModes.find((m) => m.id === 'mode-card')!.icon).toBe('💳');
  });

  it('v10 rewrites master scope individual → account_wise', async () => {
    const { db, masterScopeSettings } = createMigrationDb({
      version: 9,
      columns: {
        user_profile: CURRENT_PROFILE_COLS,
        categories: ['id', 'is_investment'],
        sms_helper_settings: [
          'parsing_enabled',
          'live_notifications_enabled',
        ],
        recurring_templates: CURRENT_RECURRING_COLS,
        transactions: CURRENT_TX_COLS,
      },
      masterScopeSettings: [
        { id: 's-cat', master_type: 'category', scope: 'individual' },
        { id: 's-pay', master_type: 'payee', scope: 'global' },
      ],
    });

    await applySchema(db);

    expect(
      masterScopeSettings.find((s) => s.id === 's-cat')!.scope,
    ).toBe('account_wise');
    expect(masterScopeSettings.find((s) => s.id === 's-pay')!.scope).toBe(
      'global',
    );
  });
});
