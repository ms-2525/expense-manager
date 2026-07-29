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
  it('defines all 12 product tables', () => {
    expect(PHASE_A_PRODUCT_TABLES).toEqual([
      'user_profile',
      'device_session',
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
    expect(PHASE_A_PRODUCT_TABLES).toHaveLength(12);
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
});

describe('seed plan', () => {
  it('seeds profile defaults, five global scopes, and system Others', () => {
    const plan = buildSeedPlan('offline', 'user-fixed-id');

    expect(plan.userId).toBe('user-fixed-id');
    expect(plan.dataMode).toBe('offline');
    expect(plan.statements.length).toBe(1 + MASTER_TYPES.length + 2);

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

    const categorySteps = plan.statements.slice(-2);
    const kinds = categorySteps.map((s) => s.params[2]);
    expect(kinds).toEqual(['income', 'expense']);
    for (const step of categorySteps) {
      expect(step.sql).toContain('Others');
      expect(step.sql).toContain('is_system');
      // is_system literal 1 in SQL VALUES (... 1, ...)
      expect(step.sql).toMatch(/,\s*1,\s*NULL/);
    }
  });

  it('can seed online mode into profile', () => {
    const plan = buildSeedPlan('online', 'online-user');
    expect(plan.statements[0].params[1]).toBe('online');
  });
});
