import { TABLE_COLUMNS } from '../tableColumns';
import { BACKUP_TABLE_KEYS } from '../types';

describe('full backup sms autofill tables', () => {
  it('includes sms autofill in backup keys and column lists', () => {
    expect(BACKUP_TABLE_KEYS).toContain('sms_autofill_settings');
    expect(BACKUP_TABLE_KEYS).toContain('sms_autofill_observations');
    expect(TABLE_COLUMNS.sms_autofill_settings).toEqual([
      'user_id',
      'category_autofill_enabled',
      'payee_autofill_enabled',
      'updated_at',
    ]);
    expect(TABLE_COLUMNS.sms_autofill_observations).toContain('transaction_id');
  });

  it('includes recurring rule tags in backup keys and column lists', () => {
    expect(BACKUP_TABLE_KEYS).toContain('recurring_template_tags');
    expect(TABLE_COLUMNS.recurring_template_tags).toEqual([
      'template_id',
      'tag_id',
      'user_id',
    ]);
  });
});
