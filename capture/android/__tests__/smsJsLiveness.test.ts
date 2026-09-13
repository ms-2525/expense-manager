import { Platform } from 'react-native';

jest.mock('expo-file-system/legacy', () => ({
  documentDirectory: 'file:///docs/',
  writeAsStringAsync: jest.fn(async () => {}),
  deleteAsync: jest.fn(async () => {}),
}));

const FileSystem = jest.requireMock('expo-file-system/legacy') as {
  writeAsStringAsync: jest.Mock;
  deleteAsync: jest.Mock;
};

import {
  SMS_JS_LIVENESS_FILENAME,
  SMS_JS_LIVENESS_MAX_AGE_MS,
  SMS_JS_LIVENESS_PULSE_MS,
  __resetSmsJsLivenessHeartbeatForTests,
  isSmsJsLivenessFresh,
  startSmsJsLivenessHeartbeat,
  stopSmsJsLivenessHeartbeat,
} from '../smsJsLiveness';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const plugin = require('../../../plugins/smsLiveNativeSources.js') as {
  SMS_JS_LIVENESS_FILENAME: string;
  SMS_JS_LIVENESS_MAX_AGE_MS: number;
  smsLiveReceiverSource: (androidPackage: string) => string;
};

describe('isSmsJsLivenessFresh', () => {
  const now = 1_700_000_000_000;

  it.each([
    ['null', null, false],
    ['undefined', undefined, false],
    ['NaN', Number.NaN, false],
    ['age 0', now, true],
    ['age at max', now - SMS_JS_LIVENESS_MAX_AGE_MS, true],
    ['age just over max', now - SMS_JS_LIVENESS_MAX_AGE_MS - 1, false],
    ['future timestamp', now + 1, false],
    ['zero written', 0, false],
  ] as const)('%s', (_label, writtenAt, expected) => {
    expect(isSmsJsLivenessFresh(writtenAt, now)).toBe(expected);
  });
});

describe('sms JS liveness constants', () => {
  it('match the native plugin (filename + max age)', () => {
    expect(SMS_JS_LIVENESS_FILENAME).toBe(plugin.SMS_JS_LIVENESS_FILENAME);
    expect(SMS_JS_LIVENESS_MAX_AGE_MS).toBe(plugin.SMS_JS_LIVENESS_MAX_AGE_MS);
    expect(SMS_JS_LIVENESS_PULSE_MS).toBeLessThan(SMS_JS_LIVENESS_MAX_AGE_MS);
    const src = plugin.smsLiveReceiverSource('com.wmsgmanager.app');
    expect(src).toContain(SMS_JS_LIVENESS_FILENAME);
    expect(src).toContain(`${SMS_JS_LIVENESS_MAX_AGE_MS}L`);
  });
});

describe('sms JS liveness heartbeat', () => {
  const originalOs = Platform.OS;

  beforeEach(() => {
    __resetSmsJsLivenessHeartbeatForTests();
    FileSystem.writeAsStringAsync.mockClear();
    FileSystem.deleteAsync.mockClear();
    Object.defineProperty(Platform, 'OS', {
      configurable: true,
      get: () => 'android',
    });
  });

  afterEach(() => {
    __resetSmsJsLivenessHeartbeatForTests();
    Object.defineProperty(Platform, 'OS', {
      configurable: true,
      get: () => originalOs,
    });
  });

  it('writes a timestamp on start', async () => {
    startSmsJsLivenessHeartbeat();
    await Promise.resolve();
    expect(FileSystem.writeAsStringAsync).toHaveBeenCalledWith(
      `file:///docs/${SMS_JS_LIVENESS_FILENAME}`,
      expect.stringMatching(/^\d+$/),
    );
  });

  it('does not start a second interval while already pulsing', async () => {
    startSmsJsLivenessHeartbeat();
    startSmsJsLivenessHeartbeat();
    await Promise.resolve();
    expect(FileSystem.writeAsStringAsync).toHaveBeenCalledTimes(1);
  });

  it('deletes the file on stop so native can run immediately', async () => {
    startSmsJsLivenessHeartbeat();
    await stopSmsJsLivenessHeartbeat();
    expect(FileSystem.deleteAsync).toHaveBeenCalledWith(
      `file:///docs/${SMS_JS_LIVENESS_FILENAME}`,
      { idempotent: true },
    );
  });
});
