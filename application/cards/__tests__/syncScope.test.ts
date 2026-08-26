// AsyncStorage mock — syncCardPaymentReminderSchedule pulls in the bill-tracker form,
// which reads the emoji-MRU prefs (AsyncStorage). Same mock as storage/prefs tests.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

import {
  markStatementHorizonSynced,
  needsStatementHorizonSync,
  resetStatementHorizonSyncForTests,
} from '../statementHorizonSyncGate';
import { resolveCardPaymentReminderSyncScope } from '../syncCardPaymentReminderSchedule';

describe('resolveCardPaymentReminderSyncScope', () => {
  it('defaults to both jobs', () => {
    expect(resolveCardPaymentReminderSyncScope()).toEqual({
      pending: true,
      statements: true,
    });
    expect(resolveCardPaymentReminderSyncScope({})).toEqual({
      pending: true,
      statements: true,
    });
  });

  it('selects a single job when only that flag is set', () => {
    expect(resolveCardPaymentReminderSyncScope({ pending: true })).toEqual({
      pending: true,
      statements: false,
    });
    expect(resolveCardPaymentReminderSyncScope({ statements: true })).toEqual({
      pending: false,
      statements: true,
    });
  });
});

describe('statementHorizonSyncGate', () => {
  beforeEach(() => {
    resetStatementHorizonSyncForTests();
  });

  it('allows one refresh per civil day', () => {
    expect(needsStatementHorizonSync('2026-08-15')).toBe(true);
    markStatementHorizonSynced('2026-08-15');
    expect(needsStatementHorizonSync('2026-08-15')).toBe(false);
    expect(needsStatementHorizonSync('2026-08-16')).toBe(true);
  });

  it('reset unblocks a same-day refresh after books replace', () => {
    markStatementHorizonSynced('2026-08-15');
    expect(needsStatementHorizonSync('2026-08-15')).toBe(false);
    resetStatementHorizonSyncForTests();
    expect(needsStatementHorizonSync('2026-08-15')).toBe(true);
  });
});
