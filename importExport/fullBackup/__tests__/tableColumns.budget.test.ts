import {
  DELETE_ORDER,
  INSERT_ORDER,
  orderRowsForInsert,
  TABLE_COLUMNS,
} from '../tableColumns';
import { BACKUP_TABLE_KEYS } from '../types';

describe('full backup budgets table', () => {
  it('includes budgets columns as integer paise and nullable end', () => {
    expect(BACKUP_TABLE_KEYS).toContain('budgets');
    expect(TABLE_COLUMNS.budgets).toEqual([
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
    ]);
    expect(INSERT_ORDER.indexOf('categories')).toBeLessThan(
      INSERT_ORDER.indexOf('budgets'),
    );
    expect(INSERT_ORDER.indexOf('subcategories')).toBeLessThan(
      INSERT_ORDER.indexOf('budgets'),
    );
    expect(DELETE_ORDER.indexOf('budgets')).toBeLessThan(
      DELETE_ORDER.indexOf('subcategories'),
    );
    expect(DELETE_ORDER.indexOf('budgets')).toBeLessThan(
      DELETE_ORDER.indexOf('categories'),
    );
  });

  it('inserts leftover slices after their parent card', () => {
    const ordered = orderRowsForInsert('budgets', [
      { id: 'fruit', parent_budget_id: 'groc' },
      { id: 'groc', parent_budget_id: null },
      { id: 'milk', parent_budget_id: 'groc' },
    ]);
    expect(ordered.map((row) => row.id)).toEqual(['groc', 'fruit', 'milk']);
  });
});
