import {
  getCreateStatements,
  PHASE_A_PRODUCT_TABLES,
  PHASE_A_TABLES,
  SCHEMA_VERSION,
} from '../schema';
import {
  STARTER_CASHBACK_PERCENTS,
  STARTER_CATEGORIES,
  STARTER_PAYMENT_MODES,
} from '../masterSeeds';
import { buildSeedPlan, MASTER_TYPES } from '../seed';

jest.mock('expo-crypto', () => ({
  randomUUID: jest.fn(() => `id-${Math.random().toString(16).slice(2)}`),
}));

/** Exact statement count from buildSeedPlan (profile + scopes + masters + types). */
function expectedSeedStatementCount(): number {
  const starterCategoryCount = STARTER_CATEGORIES.length;
  const starterSubCount = STARTER_CATEGORIES.reduce(
    (n, c) => n + (c.subcategories?.length ?? 0),
    0,
  );
  return (
    1 + // user_profile
    MASTER_TYPES.length + // global scopes
    2 + // system Others (expense + income)
    starterCategoryCount +
    starterSubCount +
    STARTER_PAYMENT_MODES.length +
    STARTER_CASHBACK_PERCENTS.length +
    4 // system account types
  );
}

describe('Phase A schema inventory (§27)', () => {
  it('defines all 34 product tables (incl. bank check days + payee aliases + SMS mappings + budgets + bill trackers + cashback caps + attachments + account notes)', () => {
    expect(PHASE_A_PRODUCT_TABLES).toEqual([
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
    ]);
    expect(PHASE_A_PRODUCT_TABLES).toHaveLength(34);
  });

  it('v29 bill-tracker tables stay in CREATE; v32 cashback cap; v33 sms mappings; v34 drops autofill; v35 payee aliases; v36 reward point value; v37 bank check days; v38 minimum balance', () => {
    expect(SCHEMA_VERSION).toBe(38);
    const ddl = getCreateStatements().join('\n');
    expect(ddl).toContain('CREATE TABLE IF NOT EXISTS budgets');
    expect(ddl).toContain('CREATE TABLE IF NOT EXISTS bill_trackers');
    expect(ddl).toContain('CREATE TABLE IF NOT EXISTS bill_tracker_cycles');
    expect(ddl).toContain('CREATE TABLE IF NOT EXISTS recurring_template_tags');
    expect(ddl).toContain('PRIMARY KEY (template_id, tag_id)');
    expect(ddl).toMatch(/cashback_rate_set INTEGER NOT NULL DEFAULT 0/);
    expect(ddl).toContain('idx_transactions_recurring_occurrence');
    expect(ddl).toContain('CREATE TABLE IF NOT EXISTS cashback_cap_rules');
    expect(ddl).toContain('CREATE TABLE IF NOT EXISTS sms_mappings');
    expect(ddl).toContain('CREATE TABLE IF NOT EXISTS payee_aliases');
    expect(ddl).toContain('CREATE TABLE IF NOT EXISTS bank_check_days');
    expect(ddl).toContain('idx_bank_check_days_account_date');
    expect(ddl).toContain(
      'account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE',
    );
    // Silent SMS Autofill retired in v34 — no autofill tables in CREATE.
    expect(ddl).not.toContain('sms_autofill');
  });

  it('v36 gives accounts and transactions a neutral reward point value column', () => {
    const statements = getCreateStatements();
    const accountsDdl = statements.find((s) =>
      s.includes('CREATE TABLE IF NOT EXISTS accounts'),
    );
    const txnDdl = statements.find((s) =>
      s.includes('CREATE TABLE IF NOT EXISTS transactions'),
    );
    expect(accountsDdl).toContain(
      'reward_point_value_paise INTEGER NOT NULL DEFAULT 100',
    );
    expect(txnDdl).toContain(
      'reward_point_value_paise INTEGER NOT NULL DEFAULT 100',
    );
  });

  it('DDL creates every Phase A table including schema_migrations', () => {
    const ddl = getCreateStatements().join('\n');
    for (const table of PHASE_A_TABLES) {
      expect(ddl).toMatch(new RegExp(`CREATE TABLE IF NOT EXISTS ${table}\\b`));
    }
  });

  it('indexes transactions by master FKs used in delete impact counts', () => {
    const ddl = getCreateStatements().join('\n');
    expect(ddl).toContain('idx_transactions_user_category');
    expect(ddl).toContain('idx_transactions_user_subcategory');
    expect(ddl).toContain('idx_transactions_user_payee');
    expect(ddl).toContain('idx_transactions_user_payment_mode');
  });

  it('includes icon columns where specified', () => {
    const ddl = getCreateStatements().join('\n');
    expect(ddl).toMatch(/CREATE TABLE IF NOT EXISTS accounts[\s\S]*?\bicon TEXT/);
    expect(ddl).toMatch(
      /CREATE TABLE IF NOT EXISTS categories[\s\S]*?\bicon TEXT/,
    );
    expect(ddl).toMatch(
      /CREATE TABLE IF NOT EXISTS payment_modes[\s\S]*?\bicon TEXT/,
    );
    expect(ddl).toMatch(
      /CREATE TABLE IF NOT EXISTS subcategories[\s\S]*?\bicon TEXT/,
    );
    expect(ddl).toMatch(
      /CREATE TABLE IF NOT EXISTS payees[\s\S]*?\bicon TEXT/,
    );
  });

  it('stores money columns as INTEGER minor units', () => {
    const ddl = getCreateStatements().join('\n');
    expect(ddl).toContain('opening_balance_minor INTEGER');
    expect(ddl).toContain('income_amount_minor INTEGER');
    expect(ddl).toContain('expense_amount_minor INTEGER');
    expect(ddl).toContain('transfer_amount_minor INTEGER');
    expect(ddl).not.toMatch(/amount_minor REAL/);
  });

  it('includes date_display_format on user_profile (UI preference only)', () => {
    const ddl = getCreateStatements().join('\n');
    expect(ddl).toMatch(
      /CREATE TABLE IF NOT EXISTS user_profile[\s\S]*?date_display_format TEXT/,
    );
    expect(ddl).toContain("'DD-MM-YYYY'");
    expect(ddl).toContain("'DD-MMM-YYYY'");
    expect(ddl).toContain("'YYYY-MM-DD'");
    expect(ddl).toContain("'MM-DD-YYYY'");
  });

  it('includes amount_display_format on user_profile', () => {
    const ddl = getCreateStatements().join('\n');
    expect(ddl).toMatch(
      /CREATE TABLE IF NOT EXISTS user_profile[\s\S]*?amount_display_format TEXT/,
    );
    expect(ddl).toContain("'indian'");
    expect(ddl).toContain("'western'");
    expect(ddl).toContain("'integer'");
  });

  it('includes time_display_format on user_profile (UI preference only)', () => {
    const ddl = getCreateStatements().join('\n');
    expect(ddl).toMatch(
      /CREATE TABLE IF NOT EXISTS user_profile[\s\S]*?time_display_format TEXT/,
    );
    expect(ddl).toContain("'12h'");
    expect(ddl).toContain("'24h'");
  });

  it('includes group_accounts_by_type on user_profile (default off)', () => {
    const ddl = getCreateStatements().join('\n');
    expect(ddl).toMatch(
      /CREATE TABLE IF NOT EXISTS user_profile[\s\S]*?group_accounts_by_type INTEGER NOT NULL DEFAULT 0/,
    );
  });

  it('defines account_types with card flag and sort_order', () => {
    const ddl = getCreateStatements().join('\n');
    expect(ddl).toMatch(/CREATE TABLE IF NOT EXISTS account_types/);
    expect(ddl).toContain('is_credit_card');
    expect(ddl).toMatch(
      /CREATE TABLE IF NOT EXISTS account_types[\s\S]*?sort_order INTEGER NOT NULL/,
    );
  });

  it('allows nullable free-text accounts.type (no enum CHECK)', () => {
    const accountsDdl = getCreateStatements().find((s) =>
      s.includes('CREATE TABLE IF NOT EXISTS accounts'),
    );
    expect(accountsDdl).toBeDefined();
    expect(accountsDdl).toMatch(/\btype TEXT,/);
    expect(accountsDdl).not.toMatch(/type TEXT NOT NULL/);
    expect(accountsDdl).not.toMatch(/type TEXT[^,]*CHECK \(type IN/);
  });

  it('defines cashback_rates with percent_bp and global uniqueness', () => {
    const ddl = getCreateStatements().join('\n');
    expect(ddl).toMatch(/CREATE TABLE IF NOT EXISTS cashback_rates/);
    expect(ddl).toContain('percent_bp INTEGER NOT NULL');
    expect(ddl).toMatch(
      /CREATE UNIQUE INDEX IF NOT EXISTS idx_cashback_rates_user_bp_global/,
    );
    expect(ddl).toMatch(/master_type IN \([\s\S]*'cashback_rate'/);
  });

  it('defines SMS helper tables per PRD-sms §12.2', () => {
    const ddl = getCreateStatements().join('\n');
    expect(ddl).toMatch(/CREATE TABLE IF NOT EXISTS sms_sync_state/);
    expect(ddl).toMatch(/last_sms_sync_at TEXT/);
    expect(ddl).toMatch(/CREATE TABLE IF NOT EXISTS sms_helper_settings/);
    expect(ddl).toContain('expense_keywords_json TEXT NOT NULL');
    expect(ddl).toMatch(/CREATE TABLE IF NOT EXISTS sms_account_keywords/);
    expect(ddl).toMatch(
      /CREATE UNIQUE INDEX IF NOT EXISTS idx_sms_account_keywords_unique/,
    );
    expect(ddl).toMatch(/CREATE TABLE IF NOT EXISTS sms_fingerprint_state/);
    expect(ddl).toContain("CHECK (state IN ('cancelled', 'added'))");
    expect(ddl).toMatch(
      /CREATE UNIQUE INDEX IF NOT EXISTS idx_sms_fingerprint_user_fp/,
    );
    const smsFpBlock = ddl.match(
      /CREATE TABLE IF NOT EXISTS sms_fingerprint_state[\s\S]*?(?=CREATE TABLE|$)/,
    )?.[0];
    expect(smsFpBlock).toBeTruthy();
    expect(smsFpBlock).not.toMatch(/account_id/);
  });

  it('transactions keep status + sms_body only (no fingerprint column)', () => {
    const txnDdl = getCreateStatements().find((s) =>
      s.includes('CREATE TABLE IF NOT EXISTS transactions'),
    );
    expect(txnDdl).toBeDefined();
    expect(txnDdl).toContain('sms_body TEXT');
    expect(txnDdl).not.toContain('sms_fingerprint');
    expect(txnDdl).not.toContain('sms_received_at');
  });
});

describe('seed plan', () => {
  it('seeds profile, scopes, Others, starters, payment modes, cashback rates, and account types', () => {
    const plan = buildSeedPlan('offline', 'user-fixed-id');

    expect(plan.userId).toBe('user-fixed-id');
    expect(plan.dataMode).toBe('offline');
    expect(plan.statements).toHaveLength(expectedSeedStatementCount());

    const profileSql = plan.statements[0].sql;
    expect(profileSql).toContain('user_profile');
    expect(plan.statements[0].params).toEqual(
      expect.arrayContaining(['user-fixed-id', 'offline']),
    );

    const scopeTypes = plan.statements
      .slice(1, 1 + MASTER_TYPES.length)
      .map((s) => s.params[2]);
    expect(scopeTypes).toEqual([...MASTER_TYPES]);
    for (const step of plan.statements.slice(1, 1 + MASTER_TYPES.length)) {
      expect(step.sql).toContain("'global'");
    }

    const othersSteps = plan.statements.filter(
      (s) =>
        s.sql.includes('INSERT INTO categories') && s.sql.includes("'Others'"),
    );
    expect(othersSteps).toHaveLength(2);
    // kind params for system Others (seed inserts expense then income)
    const kinds = othersSteps.map((s) => s.params[2]);
    expect(kinds).toEqual(['expense', 'income']);
    // System Others icon: NEGATIVE CIRCLED LATIN CAPITAL LETTER S (U+1F162)
    expect(othersSteps.map((s) => s.params[3])).toEqual(['\u{1F162}', '\u{1F162}']);
    // Others lead each kind at sort_order 0
    expect(othersSteps.map((s) => s.params[4])).toEqual([0, 0]);

    const starterCats = plan.statements.filter(
      (s) =>
        s.sql.includes('INSERT INTO categories') &&
        !s.sql.includes("'Others'"),
    );
    expect(starterCats).toHaveLength(STARTER_CATEGORIES.length);

    const subSteps = plan.statements.filter((s) =>
      s.sql.includes('INSERT INTO subcategories'),
    );
    const expectedSubs = STARTER_CATEGORIES.reduce(
      (n, c) => n + (c.subcategories?.length ?? 0),
      0,
    );
    expect(subSteps).toHaveLength(expectedSubs);
    // Food subs: name, emoji icon, sort_order within parent
    const foodSubNames = subSteps.map((s) => s.params[3]);
    expect(foodSubNames).toEqual(['Groceries', 'Dining out']);
    expect(subSteps.map((s) => s.params[4])).toEqual(['🛒', '🍽️']);
    expect(subSteps.map((s) => s.params[5])).toEqual([0, 1]);

    const modeSteps = plan.statements.filter((s) =>
      s.sql.includes('INSERT INTO payment_modes'),
    );
    expect(modeSteps).toHaveLength(STARTER_PAYMENT_MODES.length);
    expect(modeSteps.map((s) => s.params[2])).toEqual(
      STARTER_PAYMENT_MODES.map((m) => m.name),
    );
    // Dense sort_order 0..n-1
    expect(modeSteps.map((s) => s.params[4])).toEqual(
      STARTER_PAYMENT_MODES.map((_, i) => i),
    );

    const cashbackSteps = plan.statements.filter((s) =>
      s.sql.includes('INSERT INTO cashback_rates'),
    );
    expect(cashbackSteps).toHaveLength(STARTER_CASHBACK_PERCENTS.length);
    expect(cashbackSteps.map((s) => s.params[2])).toEqual(
      STARTER_CASHBACK_PERCENTS.map((p) => p * 100),
    );
    expect(cashbackSteps.map((s) => s.params[3])).toEqual(
      STARTER_CASHBACK_PERCENTS.map((_, i) => i),
    );

    const typeSteps = plan.statements.filter((s) =>
      s.sql.includes('INSERT INTO account_types'),
    );
    expect(typeSteps).toHaveLength(4);
    const typeNames = typeSteps.map((s) => s.params[1]);
    expect(typeNames).toEqual(['Bank', 'Cash', 'Wallet', 'Credit card']);
    expect(typeSteps.map((s) => s.params[3])).toEqual([0, 1, 2, 3]);
    // Credit card is the only card-kind system type (is_credit_card param)
    expect(typeSteps.map((s) => s.params[2])).toEqual([0, 0, 0, 1]);
  });

  it('assigns dense sort_order after Others for starter expense/income categories', () => {
    const plan = buildSeedPlan('offline', 'user-sort');
    const catSteps = plan.statements.filter((s) =>
      s.sql.includes('INSERT INTO categories'),
    );

    /**
     * Others: params [id, userId, kind, icon, sortOrder, …]
     * Starter: params [id, userId, name, kind, icon, sortOrder, …]
     */
    function categoriesOfKind(kind: 'expense' | 'income') {
      return catSteps
        .filter((s) =>
          s.sql.includes("'Others'")
            ? s.params[2] === kind
            : s.params[3] === kind,
        )
        .map((s) =>
          s.sql.includes("'Others'")
            ? { name: 'Others', sortOrder: s.params[4] as number }
            : {
                name: s.params[2] as string,
                sortOrder: s.params[5] as number,
              },
        );
    }

    const expense = categoriesOfKind('expense');
    const income = categoriesOfKind('income');

    expect(expense[0]).toEqual({ name: 'Others', sortOrder: 0 });
    expect(expense.map((c) => c.sortOrder)).toEqual(
      expense.map((_, i) => i),
    );
    expect(income[0]).toEqual({ name: 'Others', sortOrder: 0 });
    expect(income.map((c) => c.sortOrder)).toEqual(income.map((_, i) => i));

    expect(expense.slice(1).map((c) => c.name)).toEqual(
      STARTER_CATEGORIES.filter((c) => c.kind === 'expense').map((c) => c.name),
    );
    expect(income.slice(1).map((c) => c.name)).toEqual(
      STARTER_CATEGORIES.filter((c) => c.kind === 'income').map((c) => c.name),
    );
  });

  it('includes sort_order on master table DDL', () => {
    const ddl = getCreateStatements().join('\n');
    for (const table of [
      'categories',
      'subcategories',
      'payment_modes',
      'tags',
      'payees',
    ]) {
      expect(ddl).toMatch(
        new RegExp(
          `CREATE TABLE IF NOT EXISTS ${table}[\\s\\S]*?sort_order INTEGER NOT NULL`,
        ),
      );
    }
  });

  it('can seed online mode into profile', () => {
    const plan = buildSeedPlan('online', 'online-user');
    expect(plan.statements[0].params[1]).toBe('online');
  });
});
