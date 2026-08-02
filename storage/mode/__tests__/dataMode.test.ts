import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  clearDataMode,
  DATA_MODE_STORAGE_KEY,
  getDataMode,
  setDataMode,
} from '../dataMode';
import { SHOW_DATA_MODE_ONBOARDING } from '../dataModeFlags';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

describe('dataMode persistence', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('returns null when no mode has been chosen', async () => {
    await expect(getDataMode()).resolves.toBeNull();
  });

  it('persists offline mode across read', async () => {
    await setDataMode('offline');
    await expect(getDataMode()).resolves.toBe('offline');
    await expect(AsyncStorage.getItem(DATA_MODE_STORAGE_KEY)).resolves.toBe(
      'offline',
    );
  });

  it('persists online mode across read', async () => {
    await setDataMode('online');
    await expect(getDataMode()).resolves.toBe('online');
  });

  it('overwrites a previous mode when set again', async () => {
    await setDataMode('offline');
    await setDataMode('online');
    await expect(getDataMode()).resolves.toBe('online');
  });

  it('clears corrupted values and returns null', async () => {
    await AsyncStorage.setItem(DATA_MODE_STORAGE_KEY, 'not-a-mode');
    await expect(getDataMode()).resolves.toBeNull();
    await expect(AsyncStorage.getItem(DATA_MODE_STORAGE_KEY)).resolves.toBeNull();
  });

  it('throws when set fails so UI cannot show false success', async () => {
    // async-storage-mock already provides jest.fn methods — do not spy/restore
    // or we lose the mock implementation for later tests.
    (AsyncStorage.setItem as jest.Mock).mockRejectedValueOnce(
      new Error('disk full'),
    );

    await expect(setDataMode('offline')).rejects.toThrow('disk full');
  });

  it('clearDataMode removes the stored choice', async () => {
    await setDataMode('offline');
    await clearDataMode();
    await expect(getDataMode()).resolves.toBeNull();
  });
});

describe('SHOW_DATA_MODE_ONBOARDING flag', () => {
  it('is false while the app is Offline-only (picker kept for later Online)', () => {
    expect(SHOW_DATA_MODE_ONBOARDING).toBe(false);
  });
});
