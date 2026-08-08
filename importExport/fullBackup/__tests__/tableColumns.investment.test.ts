import {
  RESTORE_COLUMN_DEFAULTS,
  TABLE_COLUMNS,
} from '../tableColumns';

describe('full backup categories is_investment', () => {
  it('exports is_investment column on categories', () => {
    expect(TABLE_COLUMNS.categories).toContain('is_investment');
  });

  it('defaults missing is_investment to 0 on restore', () => {
    expect(RESTORE_COLUMN_DEFAULTS.categories?.is_investment).toBe(0);
  });
});
