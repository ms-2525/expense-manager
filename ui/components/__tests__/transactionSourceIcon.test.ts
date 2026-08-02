import { transactionSourceIcon } from '../transactionSourceIcon';

describe('transactionSourceIcon', () => {
  it('returns null for manual, missing, and unknown', () => {
    expect(transactionSourceIcon('manual')).toBeNull();
    expect(transactionSourceIcon(null)).toBeNull();
    expect(transactionSourceIcon(undefined)).toBeNull();
  });

  it('maps non-manual statuses to icon-only config', () => {
    expect(transactionSourceIcon('sms')).toEqual({
      library: 'ionicons',
      name: 'chatbubble-outline',
      accessibilityLabel: 'SMS',
    });
    expect(transactionSourceIcon('recurring')).toEqual({
      library: 'ionicons',
      name: 'sync-outline',
      accessibilityLabel: 'Recurring',
    });
    expect(transactionSourceIcon('excel_import')).toEqual({
      library: 'feather',
      name: 'table',
      accessibilityLabel: 'Excel import',
    });
  });
});
