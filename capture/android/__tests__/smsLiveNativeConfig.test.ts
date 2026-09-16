import { Platform } from 'react-native';

jest.mock('expo-file-system/legacy', () => ({
  documentDirectory: 'file:///docs/',
  writeAsStringAsync: jest.fn(async () => {}),
}));

const FileSystem = jest.requireMock('expo-file-system/legacy') as {
  writeAsStringAsync: jest.Mock;
};

import {
  SMS_LIVE_NATIVE_CONFIG_FILENAME,
  buildSmsLiveNativeConfig,
  writeSmsLiveNativeConfig,
} from '../smsLiveNativeConfig';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const plugin = require('../../../plugins/smsLiveNativeSources.js') as {
  SMS_LIVE_NATIVE_CONFIG_FILENAME: string;
};

describe('sms live native config filename', () => {
  it('matches the native plugin', () => {
    expect(SMS_LIVE_NATIVE_CONFIG_FILENAME).toBe(
      plugin.SMS_LIVE_NATIVE_CONFIG_FILENAME,
    );
  });
});

describe('buildSmsLiveNativeConfig', () => {
  it('enables only when parsing and live notifications are both on', () => {
    expect(
      buildSmsLiveNativeConfig({
        parsingEnabled: true,
        liveNotificationsEnabled: true,
        skip: ['otp'],
        currency: ['INR', ' ₹ '],
        expense: ['debited'],
        income: [''],
      }),
    ).toEqual({
      enabled: true,
      skip: ['otp'],
      currency: ['INR', '₹'],
      expense: ['debited'],
      income: [],
    });
  });

  it('stays disabled when live is off', () => {
    expect(
      buildSmsLiveNativeConfig({
        parsingEnabled: true,
        liveNotificationsEnabled: false,
      }).enabled,
    ).toBe(false);
  });
});

describe('writeSmsLiveNativeConfig', () => {
  const originalOs = Platform.OS;

  beforeEach(() => {
    FileSystem.writeAsStringAsync.mockClear();
    Object.defineProperty(Platform, 'OS', {
      configurable: true,
      get: () => 'android',
    });
  });

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', {
      configurable: true,
      get: () => originalOs,
    });
  });

  it('writes JSON next to the JS liveness file', async () => {
    await writeSmsLiveNativeConfig({
      enabled: true,
      skip: ['otp'],
      currency: ['INR'],
      expense: ['debited'],
      income: ['credited'],
    });
    expect(FileSystem.writeAsStringAsync).toHaveBeenCalledWith(
      `file:///docs/${SMS_LIVE_NATIVE_CONFIG_FILENAME}`,
      expect.stringContaining('"enabled":true'),
    );
  });
});
