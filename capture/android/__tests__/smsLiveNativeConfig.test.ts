import { Platform } from 'react-native';

let mockDocumentDirectory: string | null = 'file:///docs/';

jest.mock('expo-file-system/legacy', () => ({
  get documentDirectory() { return mockDocumentDirectory; },
  writeAsStringAsync: jest.fn(async () => {}),
  moveAsync: jest.fn(async () => {}),
  deleteAsync: jest.fn(async () => {}),
}));

const FileSystem = jest.requireMock('expo-file-system/legacy') as {
  writeAsStringAsync: jest.Mock;
  moveAsync: jest.Mock;
  deleteAsync: jest.Mock;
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

  it.each([
    [false, false], [false, true], [true, false],
  ])('stays disabled when parsing=%s and live=%s', (parsingEnabled, liveNotificationsEnabled) => {
    expect(
      buildSmsLiveNativeConfig({
        parsingEnabled,
        liveNotificationsEnabled,
      }).enabled,
    ).toBe(false);
  });
});

describe('writeSmsLiveNativeConfig', () => {
  const originalOs = Platform.OS;

  beforeEach(() => {
    mockDocumentDirectory = 'file:///docs/';
    FileSystem.writeAsStringAsync.mockReset().mockResolvedValue(undefined);
    FileSystem.moveAsync.mockReset().mockResolvedValue(undefined);
    FileSystem.deleteAsync.mockReset().mockResolvedValue(undefined);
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

  it('writes the notification settings snapshot for the native receiver', async () => {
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
    const temporaryUri = FileSystem.writeAsStringAsync.mock.calls[0][0];
    expect(FileSystem.writeAsStringAsync).toHaveBeenCalledWith(
      expect.stringMatching(/sms_live_native\.json\.\d+\.\d+\.tmp$/),
      expect.stringContaining('"enabled":true'),
    );
    expect(FileSystem.moveAsync).toHaveBeenCalledWith({
      from: temporaryUri, to: `file:///docs/${SMS_LIVE_NATIVE_CONFIG_FILENAME}`,
    });
  });

  it('keeps the last complete settings readable until the replacement is ready', async () => {
    const uri = `file:///docs/${SMS_LIVE_NATIVE_CONFIG_FILENAME}`;
    const previous = JSON.stringify({ enabled: true, currency: ['INR'] });
    const disk = new Map([[uri, previous]]);
    let finishWrite!: () => void;
    FileSystem.writeAsStringAsync.mockImplementationOnce((path, json) => {
      disk.set(path, '{');
      return new Promise<void>((resolve) => {
        finishWrite = () => { disk.set(path, json); resolve(); };
      });
    });
    FileSystem.moveAsync.mockImplementationOnce(async ({ from, to }) => {
      disk.set(to, disk.get(from)!);
      disk.delete(from);
    });
    const next = buildSmsLiveNativeConfig({ parsingEnabled: true, liveNotificationsEnabled: false });
    const writing = writeSmsLiveNativeConfig(next);
    await Promise.resolve();
    expect(disk.get(uri)).toBe(previous);
    expect(FileSystem.moveAsync).not.toHaveBeenCalled();
    finishWrite();
    await writing;
    expect(JSON.parse(disk.get(uri)!)).toEqual(next);
  });

  it('publishes overlapping writes in order using distinct temporary files', async () => {
    let finishFirst!: () => void;
    FileSystem.writeAsStringAsync.mockImplementationOnce(() => new Promise<void>((resolve) => { finishFirst = resolve; }));
    const on = buildSmsLiveNativeConfig({ parsingEnabled: true, liveNotificationsEnabled: true });
    const off = buildSmsLiveNativeConfig({ parsingEnabled: true, liveNotificationsEnabled: false });
    const first = writeSmsLiveNativeConfig(on);
    const second = writeSmsLiveNativeConfig(off);
    await Promise.resolve();
    expect(FileSystem.writeAsStringAsync).toHaveBeenCalledTimes(1);
    expect(FileSystem.moveAsync).not.toHaveBeenCalled();
    finishFirst();
    await Promise.all([first, second]);
    const [firstWrite, secondWrite] = FileSystem.writeAsStringAsync.mock.calls;
    expect(firstWrite[0]).not.toBe(secondWrite[0]);
    expect(JSON.parse(firstWrite[1]).enabled).toBe(true);
    expect(JSON.parse(secondWrite[1]).enabled).toBe(false);
    expect(FileSystem.moveAsync.mock.calls.map(([options]) => options.from)).toEqual([firstWrite[0], secondWrite[0]]);
  });

  it.each(['writeAsStringAsync', 'moveAsync'] as const)('preserves the live snapshot and reports a %s failure', async (method) => {
    const error = new Error('Disk write failed');
    FileSystem[method].mockRejectedValueOnce(error);
    const next = buildSmsLiveNativeConfig({ parsingEnabled: true, liveNotificationsEnabled: false });
    await expect(writeSmsLiveNativeConfig(next)).rejects.toBe(error);
    expect(FileSystem.deleteAsync).toHaveBeenCalledWith(expect.stringMatching(/\.tmp$/), { idempotent: true });
    expect(FileSystem.deleteAsync).not.toHaveBeenCalledWith(`file:///docs/${SMS_LIVE_NATIVE_CONFIG_FILENAME}`, expect.anything());
    await expect(writeSmsLiveNativeConfig(next)).resolves.toBeUndefined();
  });

  it('reports the original failure even if temporary-file cleanup fails', async () => {
    FileSystem.moveAsync.mockRejectedValueOnce(new Error('Move failed'));
    FileSystem.deleteAsync.mockRejectedValueOnce(new Error('Cleanup failed'));
    await expect(writeSmsLiveNativeConfig(buildSmsLiveNativeConfig({ parsingEnabled: true, liveNotificationsEnabled: true })))
      .rejects.toThrow('Move failed');
  });

  it('reports a missing Android document directory without claiming settings were saved', async () => {
    mockDocumentDirectory = null;
    await expect(writeSmsLiveNativeConfig(buildSmsLiveNativeConfig({ parsingEnabled: true, liveNotificationsEnabled: true })))
      .rejects.toThrow('Could not access SMS notification settings.');
    expect(FileSystem.writeAsStringAsync).not.toHaveBeenCalled();
  });

  it.each(['ios', 'web'])('does not publish an Android snapshot on %s', async (os) => {
    Object.defineProperty(Platform, 'OS', { configurable: true, get: () => os });
    await writeSmsLiveNativeConfig(buildSmsLiveNativeConfig({ parsingEnabled: true, liveNotificationsEnabled: true }));
    expect(FileSystem.writeAsStringAsync).not.toHaveBeenCalled();
    expect(FileSystem.moveAsync).not.toHaveBeenCalled();
  });
});
