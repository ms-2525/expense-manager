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

  it('inserts linked transactions after the transaction they point at', () => {
    const ordered = orderRowsForInsert('transactions', [
      { id: 'child', linked_transaction_id: 'parent' },
      { id: 'other', linked_transaction_id: null },
      { id: 'parent', linked_transaction_id: null },
      { id: 'grandchild', linked_transaction_id: 'child' },
    ]);
    const ids = ordered.map((row) => row.id);
    expect(ids.indexOf('parent')).toBeLessThan(ids.indexOf('child'));
    expect(ids.indexOf('child')).toBeLessThan(ids.indexOf('grandchild'));
    expect(ids).toHaveLength(4);
  });
});

describe('full backup bill tracker tables', () => {
  it('includes tracker tables after parents and deletes children first', () => {
    expect(BACKUP_TABLE_KEYS).toContain('bill_trackers');
    expect(INSERT_ORDER.indexOf('bill_trackers')).toBeLessThan(
      INSERT_ORDER.indexOf('bill_tracker_cycles'),
    );
    expect(INSERT_ORDER.indexOf('bill_tracker_cycles')).toBeLessThan(
      INSERT_ORDER.indexOf('bill_tracker_payments'),
    );
    expect(DELETE_ORDER.indexOf('bill_tracker_payments')).toBeLessThan(
      DELETE_ORDER.indexOf('bill_tracker_cycles'),
    );
    expect(DELETE_ORDER.indexOf('bill_tracker_cycles')).toBeLessThan(
      DELETE_ORDER.indexOf('bill_trackers'),
    );
    expect(TABLE_COLUMNS.bill_trackers).toContain('billing_cycle_day');
    expect(TABLE_COLUMNS.bill_tracker_cycles).toContain(
      'statement_amount_minor',
    );
  });
});
