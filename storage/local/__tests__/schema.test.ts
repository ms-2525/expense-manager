import {
  getCreateStatements,
  PHASE_A_PRODUCT_TABLES,
  PHASE_A_TABLES,
} from '../schema';
import { buildSeedPlan, MASTER_TYPES } from '../seed';

jest.mock('expo-crypto', () => ({
  randomUUID: jest.fn(() => `id-${Math.random().toString(16).slice(2)}`),
}));

describe('Phase A schema inventory (§27)', () => {
  it('defines all 13 product tables (incl. account_types)', () => {
    expect(PHASE_A_PRODUCT_TABLES).toEqual([
      'user_profile',
      'device_session',
      'account_types',
      'accounts',
      'master_scope_settings',
      'categories',
      'subcategories',
      'payment_modes',
      'tags',
      'payees',
      'transactions',
      'transaction_tags',
      'recurring_templates',
    ]);
    expect(PHASE_A_PRODUCT_TABLES).toHaveLength(13);
  });

  it('DDL creates every Phase A table including schema_migrations', () => {
    const ddl = getCreateStatements().join('\n');
    for (const table of PHASE_A_TABLES) {
      expect(ddl).toMatch(new RegExp(`CREATE TABLE IF NOT EXISTS ${table}\\b`));
    }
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
});

describe('seed plan', () => {
  it('seeds profile defaults, five global scopes, system Others, and account types', () => {
    const plan = buildSeedPlan('offline', 'user-fixed-id');

    expect(plan.userId).toBe('user-fixed-id');
    expect(plan.dataMode).toBe('offline');
    // profile + 5 scopes + 2 Others + 4 account types
    expect(plan.statements.length).toBe(1 + MASTER_TYPES.length + 2 + 4);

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
      expect(step.params[2]).toEqual(expect.any(String));
    }

    const categorySteps = plan.statements.slice(
      1 + MASTER_TYPES.length,
      1 + MASTER_TYPES.length + 2,
    );
    const kinds = categorySteps.map((s) => s.params[2]);
    expect(kinds).toEqual(['income', 'expense']);
    for (const step of categorySteps) {
      expect(step.sql).toContain('Others');
      expect(step.sql).toContain('is_system');
      // is_system literal 1 in SQL VALUES (... 1, ...)
      expect(step.sql).toMatch(/,\s*1,\s*NULL/);
    }

    const typeSteps = plan.statements.slice(-4);
    const typeNames = typeSteps.map((s) => s.params[1]);
    expect(typeNames).toEqual(['Bank', 'Cash', 'Wallet', 'Credit card']);
    expect(typeSteps[3].params[2]).toBe(1); // Credit card is_credit_card
  });


  it('can seed online mode into profile', () => {
    const plan = buildSeedPlan('online', 'online-user');
    expect(plan.statements[0].params[1]).toBe('online');
  });
});
