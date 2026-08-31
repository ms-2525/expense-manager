import {
  BACKUP_USER_SCOPE_SQL,
  deleteSqlForRestoreTable,
  selectSqlForBackupTable,
  TABLE_COLUMNS,
} from '../tableColumns';

describe('cashback cap backup user scope', () => {
  it('child cap tables have no user_id column', () => {
    expect(TABLE_COLUMNS.cashback_cap_rule_rates).not.toContain('user_id');
    expect(TABLE_COLUMNS.cashback_cap_period_overrides).not.toContain('user_id');
  });

  it('uses parent rule scope for load and delete', () => {
    expect(selectSqlForBackupTable('cashback_cap_rule_rates')).toContain(
      'cashback_cap_rules',
    );
    expect(selectSqlForBackupTable('cashback_cap_period_overrides')).toContain(
      'cashback_cap_rules',
    );
    expect(deleteSqlForRestoreTable('cashback_cap_rule_rates')).toBe(
      BACKUP_USER_SCOPE_SQL.cashback_cap_rule_rates!.deleteByUser,
    );
    expect(deleteSqlForRestoreTable('cashback_cap_period_overrides')).toBe(
      BACKUP_USER_SCOPE_SQL.cashback_cap_period_overrides!.deleteByUser,
    );
  });

  it('parent cap rules still use user_id', () => {
    expect(selectSqlForBackupTable('cashback_cap_rules')).toBe(
      'SELECT * FROM cashback_cap_rules WHERE user_id = ?',
    );
    expect(deleteSqlForRestoreTable('cashback_cap_rules')).toBe(
      'DELETE FROM cashback_cap_rules WHERE user_id = ?',
    );
  });
});
