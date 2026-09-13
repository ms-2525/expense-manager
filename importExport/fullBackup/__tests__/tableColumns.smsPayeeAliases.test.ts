import {
  DELETE_ORDER,
  INSERT_ORDER,
  selectSqlForBackupTable,
  deleteSqlForRestoreTable,
  TABLE_COLUMNS,
} from '../tableColumns';
import { BACKUP_TABLE_KEYS } from '../types';

describe('full backup payee_aliases', () => {
  it('is a backup table with CREATE columns', () => {
    expect(BACKUP_TABLE_KEYS).toContain('payee_aliases');
    expect(TABLE_COLUMNS.payee_aliases).toEqual([
      'id',
      'user_id',
      'payee_id',
      'alias',
      'sort_order',
      'created_at',
    ]);
  });

  it('selects and deletes by user_id', () => {
    expect(selectSqlForBackupTable('payee_aliases')).toBe(
      'SELECT * FROM payee_aliases WHERE user_id = ?',
    );
    expect(deleteSqlForRestoreTable('payee_aliases')).toBe(
      'DELETE FROM payee_aliases WHERE user_id = ?',
    );
  });

  it('inserts after payees and deletes before payees', () => {
    expect(INSERT_ORDER.indexOf('payee_aliases')).toBeGreaterThan(
      INSERT_ORDER.indexOf('payees'),
    );
    expect(DELETE_ORDER.indexOf('payee_aliases')).toBeLessThan(
      DELETE_ORDER.indexOf('payees'),
    );
  });
});
