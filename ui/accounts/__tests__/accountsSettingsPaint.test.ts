import {
  accountsSettingsLoadErrorMessage,
  accountsSettingsPaint,
} from '../accountsSettingsPaint';

describe('accountsSettingsPaint', () => {
  it('never treats a failed load as “No accounts yet”', () => {
    expect(
      accountsSettingsPaint({
        loading: false,
        error: 'db locked',
        rowCount: 0,
      }),
    ).toBe('error');
  });

  it('shows empty only after a successful load with no rows', () => {
    expect(
      accountsSettingsPaint({
        loading: false,
        error: null,
        rowCount: 0,
      }),
    ).toBe('empty');
  });

  it('keeps the list when a refresh fails but rows are already painted', () => {
    expect(
      accountsSettingsPaint({
        loading: false,
        error: 'timeout',
        rowCount: 3,
      }),
    ).toBe('list');
  });

  it('prefers the spinner while a load is in flight', () => {
    expect(
      accountsSettingsPaint({
        loading: true,
        error: 'stale',
        rowCount: 0,
      }),
    ).toBe('loading');
  });
});

describe('accountsSettingsLoadErrorMessage', () => {
  it('uses the Error message, else a retryable fallback', () => {
    expect(accountsSettingsLoadErrorMessage(new Error('db locked'))).toBe(
      'db locked',
    );
    expect(accountsSettingsLoadErrorMessage('nope')).toBe(
      'Could not load accounts.',
    );
  });
});
