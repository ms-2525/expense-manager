import { BUDGET_GRAINS } from '../domain/types';
import { BUDGET_TABLES, getBudgetCreateStatements } from '../storage/tables';

describe('budget create statements', () => {
  const sql = getBudgetCreateStatements().join('\n');

  it('creates one budgets table with integer paise and ISO dates', () => {
    expect(BUDGET_TABLES).toEqual(['budgets']);
    expect(sql).toMatch(/CREATE TABLE IF NOT EXISTS budgets \(/);
    expect(sql).toMatch(/amount_minor INTEGER NOT NULL/);
    expect(sql).toMatch(/start_iso TEXT NOT NULL/);
    expect(sql).toMatch(/end_iso TEXT,/);
    expect(sql).not.toMatch(/end_iso TEXT NOT NULL/);
  });

  it('does not store category or subcategory names', () => {
    expect(sql).not.toMatch(/category_name/);
    expect(sql).not.toMatch(/subcategory_name/);
    expect(sql).not.toMatch(/\bname TEXT/);
  });

  it('uses the domain grain list in the CHECK', () => {
    expect(BUDGET_GRAINS).toEqual([
      'day',
      'week',
      'month',
      'quarter',
      'half-year',
      'year',
    ]);
    for (const grain of BUDGET_GRAINS) {
      expect(sql).toContain(`'${grain}'`);
    }
  });
});
