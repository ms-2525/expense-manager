import {
  DELETE_ORDER,
  INSERT_ORDER,
  TABLE_COLUMNS,
  deleteSqlForRestoreTable,
  selectSqlForBackupTable,
} from '../tableColumns';
import { BACKUP_TABLE_KEYS } from '../types';

describe('full backup sms mapping table', () => {
  it('includes sms mappings in backup keys and column lists', () => {
    expect(BACKUP_TABLE_KEYS).toContain('sms_mappings');
    expect(TABLE_COLUMNS.sms_mappings).toEqual([
      'id',
      'user_id',
      'match',
      'category_id',
      'subcategory_id',
      'payee_id',
      'created_at',
      'updated_at',
    ]);
  });

  it('scopes backup load and restore delete by user', () => {
    expect(selectSqlForBackupTable('sms_mappings')).toBe(
      'SELECT * FROM sms_mappings WHERE user_id = ?',
    );
    expect(deleteSqlForRestoreTable('sms_mappings')).toBe(
      'DELETE FROM sms_mappings WHERE user_id = ?',
    );
  });

  it('restores mappings after their master parents and deletes before them', () => {
    expect(INSERT_ORDER.indexOf('sms_mappings')).toBeGreaterThan(
      INSERT_ORDER.indexOf('payees'),
    );
    expect(DELETE_ORDER.indexOf('sms_mappings')).toBeLessThan(
      DELETE_ORDER.indexOf('categories'),
    );
    expect(DELETE_ORDER.indexOf('sms_mappings')).toBeLessThan(
      DELETE_ORDER.indexOf('payees'),
    );
  });
});
