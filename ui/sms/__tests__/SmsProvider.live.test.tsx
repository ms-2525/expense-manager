import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { AppState, Platform, type AppStateStatus } from 'react-native';

import type { CapturedSmsMessage } from '@/capture/smsTypes';
import type { SmsCandidate } from '@/domain/sms';
import { SmsProvider, useSms } from '../SmsProvider';
import { __resetSmsNotificationDedupeForTests } from '../notifications';

jest.mock('expo-router', () => {
  const router = { push: jest.fn() };
  return { useRouter: () => router };
});
jest.mock('@/storage/mode/DataModeContext', () => ({
  useDataMode: () => ({ userId: 'sms-test-user' }),
}));
jest.mock('@/capture', () => ({
  isSmsFeatureAvailable: jest.fn(() => true),
  checkSmsReadPermission: jest.fn(async () => true),
  recheckSmsReadPermission: jest.fn(async () => true),
  requestSmsReadPermission: jest.fn(async () => 'granted'),
  subscribeToIncomingSms: jest.fn(() => ({ remove: jest.fn() })),
  startSmsJsLivenessHeartbeat: jest.fn(),
  stopSmsJsLivenessHeartbeat: jest.fn(async () => {}),
}));
jest.mock('@/application/sms', () => ({
  processLiveSms: jest.fn(),
  runCatchUpSync: jest.fn(async () => []),
  runFullRescan: jest.fn(async () => []),
  loadSmsParseContext: jest.fn(async () => ({
    accounts: [], accountKeywordCounts: {}, fingerprintStates: {}, ledgerDuplicates: [],
  })),
}));
jest.mock('@/storage/local', () => ({
  openAppDatabase: jest.fn(async () => ({})),
  upsertSmsFingerprintCancelled: jest.fn(async () => {}),
  getMasterScope: jest.fn(async () => 'global'),
  listPayees: jest.fn(async () => []),
}));
jest.mock('@/storage/local/smsHelper', () => ({
  getSmsHelperSettings: jest.fn(async () => ({ parsingEnabled: true, liveNotificationsEnabled: true })),
  getSmsSyncState: jest.fn(async () => ({ lastSmsSyncAt: null })),
}));
jest.mock('@/storage/local/profile', () => ({
  getUserProfile: jest.fn(async () => null),
}));
jest.mock('@/storage/sms/permissionAsk', () => ({
  getSmsInAppAskState: jest.fn(async () => 'accepted'),
  setSmsInAppAskState: jest.fn(async () => {}),
}));
jest.mock('../syncSmsLiveTrayGate', () => ({ syncSmsLiveTrayGate: jest.fn(async () => {}) }));
jest.mock('../useSmsNotificationTapOpen', () => ({ useSmsNotificationTapOpen: jest.fn() }));
jest.mock('@/features/smsPayeeAliases/storage/store', () => ({
  listPayeeAliasesForUser: jest.fn(async () => []),
  groupAliasesByPayee: jest.fn(() => new Map()),
}));
jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  getPermissionsAsync: jest.fn(async () => ({ granted: true })),
  requestPermissionsAsync: jest.fn(async () => ({ granted: true })),
  setNotificationChannelAsync: jest.fn(async () => {}),
  scheduleNotificationAsync: jest.fn(async () => 'test-id'),
  AndroidImportance: { HIGH: 4 },
  AndroidNotificationPriority: { MAX: 'max' },
}));

const capture = jest.requireMock('@/capture') as {
  subscribeToIncomingSms: jest.Mock;
};
const pipeline = jest.requireMock('@/application/sms') as { processLiveSms: jest.Mock };
const notifications = jest.requireMock('expo-notifications') as { scheduleNotificationAsync: jest.Mock };
const settings = jest.requireMock('@/storage/local/smsHelper') as { getSmsHelperSettings: jest.Mock };
const gate = jest.requireMock('../syncSmsLiveTrayGate') as { syncSmsLiveTrayGate: jest.Mock };

const message: CapturedSmsMessage = {
  body: 'INR 1,250.00 debited on 03-08-26',
  receivedAt: '2026-08-03T13:00:00.000Z',
  originatingAddress: 'BANK',
};
const candidate: SmsCandidate = {
  ...message,
  fingerprint: 'hash:live-test',
  typeGuess: 'expense', amountMinor: 125000,
  transactionDate: '2026-08-03', transactionTime: '13:00:00', dateSource: 'message',
  accountMatch: { kind: 'none', matchedAccountIds: [] },
  possibleDuplicate: false,
};

let state: ReturnType<typeof useSms>;
function InboxProbe() {
  state = useSms();
  return null;
}

describe('live SMS inbox with Android-owned notifications', () => {
  const originalOs = Platform.OS;
  let tree: renderer.ReactTestRenderer;
  let incoming: (message: CapturedSmsMessage) => void;
  let appStateListeners: Set<(state: AppStateStatus) => void>;
  let appStateSpy: jest.SpyInstance;

  beforeEach(async () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, get: () => 'android' });
    jest.clearAllMocks();
    __resetSmsNotificationDedupeForTests();
    settings.getSmsHelperSettings.mockResolvedValue({ parsingEnabled: true, liveNotificationsEnabled: true });
    pipeline.processLiveSms.mockResolvedValue({ candidate, shouldNotify: true });
    gate.syncSmsLiveTrayGate.mockResolvedValue(undefined);
    appStateListeners = new Set();
    appStateSpy = jest.spyOn(AppState, 'addEventListener').mockImplementation((_event, listener) => {
      appStateListeners.add(listener);
      return { remove: () => { appStateListeners.delete(listener); } };
    });
    capture.subscribeToIncomingSms.mockImplementation((handler) => {
      incoming = handler;
      return { remove: jest.fn() };
    });
    await act(async () => { tree = renderer.create(<SmsProvider><InboxProbe /></SmsProvider>); });
  });
  afterEach(() => {
    act(() => { tree.unmount(); });
    appStateSpy.mockRestore();
    Object.defineProperty(Platform, 'OS', { configurable: true, get: () => originalOs });
  });

  it.each(['active', 'background'] as const)('updates the inbox in %s without posting a second notification', async (appState) => {
    await act(async () => {
      for (const listener of appStateListeners) listener(appState);
    });
    await act(async () => { incoming(message); });
    expect(state.candidates).toEqual([candidate]);
    expect(notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('replaying a queued live event after foreground return only updates the inbox', async () => {
    await act(async () => {
      for (const listener of appStateListeners) listener('background');
    });
    await act(async () => {
      for (const listener of appStateListeners) listener('active');
    });
    await act(async () => { incoming(message); });
    expect(state.candidates).toEqual([candidate]);
    expect(notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('keeps inbox processing independent of a stalled background settings refresh', async () => {
    settings.getSmsHelperSettings.mockReturnValueOnce(new Promise(() => {}));
    await act(async () => {
      for (const listener of appStateListeners) listener('background');
      incoming(message);
    });
    expect(state.candidates).toEqual([candidate]);
    expect(notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('ignores non-candidates without clearing existing inbox entries', async () => {
    await act(async () => { incoming(message); });
    pipeline.processLiveSms.mockResolvedValueOnce({ candidate: null, shouldNotify: false });
    await act(async () => { incoming({ ...message, body: 'OTP 123456' }); });
    expect(state.candidates).toEqual([candidate]);
  });

  it('coalesces simultaneous copies into one inbox row', async () => {
    await act(async () => { incoming(message); incoming(message); });
    expect(pipeline.processLiveSms).toHaveBeenCalledTimes(1);
    expect(state.candidates).toEqual([candidate]);
  });

  it('continues updating the inbox when live notifications are switched off', async () => {
    settings.getSmsHelperSettings.mockResolvedValue({ parsingEnabled: true, liveNotificationsEnabled: false });
    await act(async () => { await state.refreshFeatureToggles(); incoming(message); });
    expect(state.candidates).toEqual([candidate]);
    expect(gate.syncSmsLiveTrayGate).toHaveBeenLastCalledWith({}, 'sms-test-user', expect.objectContaining({
      parsingEnabled: true, liveNotificationsEnabled: false,
    }));
    expect(notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('stops the inbox listener and disables the native gate when parsing is switched off', async () => {
    const subscription = capture.subscribeToIncomingSms.mock.results.at(-1)!.value;
    settings.getSmsHelperSettings.mockResolvedValue({ parsingEnabled: false, liveNotificationsEnabled: true });
    await act(async () => { await state.refreshFeatureToggles(); });
    expect(subscription.remove).toHaveBeenCalled();
    expect(state.candidates).toEqual([]);
    expect(gate.syncSmsLiveTrayGate).toHaveBeenLastCalledWith({}, 'sms-test-user', expect.objectContaining({
      parsingEnabled: false, liveNotificationsEnabled: true,
    }));
  });

  it('preserves the last inbox entries and allows retry when live parsing fails', async () => {
    const log = jest.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      await act(async () => { incoming(message); });
      pipeline.processLiveSms.mockRejectedValueOnce(new Error('SMS read failed'));
      await act(async () => { incoming(message); });
      expect(state.candidates).toEqual([candidate]);
      expect(state.syncError).toBe('SMS read failed');
      await act(async () => { incoming(message); });
      expect(state.syncError).toBeNull();
      expect(state.candidates).toEqual([candidate]);
      expect(notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
    } finally {
      log.mockRestore();
    }
  });

  it('keeps the last inbox paint and reports a failed native settings refresh', async () => {
    const log = jest.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      await act(async () => { incoming(message); });
      gate.syncSmsLiveTrayGate.mockRejectedValueOnce(new Error('Could not publish SMS settings'));
      settings.getSmsHelperSettings.mockResolvedValue({ parsingEnabled: false, liveNotificationsEnabled: false });
      await act(async () => { await state.refreshFeatureToggles(); });
      expect(state.candidates).toEqual([candidate]);
      expect(state.parsingEnabled).toBe(true);
      expect(state.syncError).toBe('Could not publish SMS settings');
    } finally {
      log.mockRestore();
    }
  });
});
