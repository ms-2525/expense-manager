import { transactionSourceIcon } from '../transactionSourceIcon';

describe('transactionSourceIcon', () => {
  it('returns null for manual, missing, and unknown', () => {
    expect(transactionSourceIcon('manual')).toBeNull();
    expect(transactionSourceIcon(null)).toBeNull();
    expect(transactionSourceIcon(undefined)).toBeNull();
  });

  it('maps non-manual statuses to icon-only config', () => {
    expect(transactionSourceIcon('sms')).toEqual({
      name: 'chatbubble-outline',
      accessibilityLabel: 'SMS',
    });
    expect(transactionSourceIcon('recurring')).toEqual({
      name: 'sync-outline',
      accessibilityLabel: 'Recurring',
    });
    expect(transactionSourceIcon('excel_import')).toEqual({
      name: 'grid-outline',
      accessibilityLabel: 'Excel import',
    });
  });
});
