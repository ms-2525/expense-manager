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
      payeeScope: 'global',
      dateFormat: 'DD-MM-YYYY',
      timeFormat: '24h',
      payees: [],
      accounts: [],
    });
  });

  it('keeps payees, account keywords, and the profile clock format', () => {
    expect(
      buildSmsLiveNativeConfig({
        parsingEnabled: true,
        liveNotificationsEnabled: true,
        payeeScope: 'account_wise',
        dateFormat: 'DD-MMM-YYYY',
        timeFormat: '12h',
        payees: [
          { name: ' MakeMyTrip ', accountId: null, aliases: ['MAKEMYTRIP', ' '] },
          { name: '  ', accountId: 'acc-1', aliases: ['X'] },
        ],
        accounts: [
          { id: 'acc-1', keywords: ['hdfc', ''] },
          { id: ' ', keywords: ['nope'] },
        ],
      }),
    ).toMatchObject({
      payeeScope: 'account_wise',
      dateFormat: 'DD-MMM-YYYY',
      timeFormat: '12h',
      payees: [{ name: 'MakeMyTrip', accountId: null, aliases: ['MAKEMYTRIP'] }],
      accounts: [{ id: 'acc-1', keywords: ['hdfc'] }],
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
      payeeScope: 'global',
      dateFormat: 'DD-MM-YYYY',
      timeFormat: '24h',
      payees: [],
      accounts: [],
    });
    expect(FileSystem.writeAsStringAsync).toHaveBeenCalledWith(
      `file:///docs/${SMS_LIVE_NATIVE_CONFIG_FILENAME}`,
      expect.stringContaining('"enabled":true'),
    );
  });
});
