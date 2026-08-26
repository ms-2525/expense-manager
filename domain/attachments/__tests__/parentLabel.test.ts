import { attachmentParentLabel } from '../parentLabel';

describe('attachmentParentLabel', () => {
  it('labels account-note parents per ticket 19', () => {
    expect(attachmentParentLabel('account_note', 'HDFC')).toBe(
      'Account notes · HDFC',
    );
    expect(attachmentParentLabel('account_note', '  ')).toBe(
      'Account notes · Account',
    );
    expect(attachmentParentLabel('account_note', null)).toBe(
      'Account notes · Account',
    );
  });

  it('labels bill-tracker note parents', () => {
    expect(attachmentParentLabel('bill_tracker_note', 'HDFC CC 2')).toBe(
      'Card tracker · HDFC CC 2',
    );
    expect(attachmentParentLabel('bill_tracker_note', null)).toBe(
      'Card tracker · Tracker',
    );
  });

  it('keeps transaction display ids (or em dash)', () => {
    expect(attachmentParentLabel('transaction', 'T-000001')).toBe('T-000001');
    expect(attachmentParentLabel('transaction', null)).toBe('—');
    expect(attachmentParentLabel('transaction', '')).toBe('—');
  });
});
