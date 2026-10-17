import { Platform } from 'react-native';

import { ensureSmsNotificationSetup } from '../notifications';
import { __resetAndroidTrayNotificationPresentationForTests } from '@/ui/notifications/androidTray';

jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  getPermissionsAsync: jest.fn(async () => ({ granted: true })),
  requestPermissionsAsync: jest.fn(async () => ({ granted: true })),
  setNotificationChannelAsync: jest.fn(async () => {}),
  scheduleNotificationAsync: jest.fn(),
  AndroidImportance: { HIGH: 4 },
  AndroidNotificationPriority: { MAX: 'max' },
}));
const notifications = jest.requireMock('expo-notifications') as {
  setNotificationHandler: jest.Mock;
  getPermissionsAsync: jest.Mock;
  requestPermissionsAsync: jest.Mock;
  setNotificationChannelAsync: jest.Mock;
  scheduleNotificationAsync: jest.Mock;
};

describe('Bank SMS permission and channel setup', () => {
  const originalOs = Platform.OS;
  beforeEach(() => {
    jest.clearAllMocks();
    __resetAndroidTrayNotificationPresentationForTests();
    notifications.getPermissionsAsync.mockResolvedValue({ granted: true });
    notifications.requestPermissionsAsync.mockResolvedValue({ granted: true });
    notifications.setNotificationChannelAsync.mockResolvedValue(undefined);
    Object.defineProperty(Platform, 'OS', { configurable: true, get: () => 'android' });
  });
  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { configurable: true, get: () => originalOs });
  });

  it('arms the existing Bank SMS channel without posting a JavaScript notification', async () => {
    expect(await ensureSmsNotificationSetup()).toBe(true);
    expect(notifications.setNotificationChannelAsync).toHaveBeenCalledWith('sms-candidates', {
      name: 'Bank SMS', importance: 4, vibrationPattern: [0, 250, 250, 250],
    });
    expect(notifications.requestPermissionsAsync).not.toHaveBeenCalled();
    expect(notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it.each([true, false])('requests missing permission and enables live only if granted=%s', async (granted) => {
    notifications.getPermissionsAsync.mockResolvedValue({ granted: false });
    notifications.requestPermissionsAsync.mockResolvedValue({ granted });
    expect(await ensureSmsNotificationSetup()).toBe(granted);
    expect(notifications.setNotificationChannelAsync).toHaveBeenCalledTimes(granted ? 1 : 0);
  });

  it('can arm the channel after an earlier permission denial', async () => {
    notifications.getPermissionsAsync.mockResolvedValue({ granted: false });
    notifications.requestPermissionsAsync.mockResolvedValueOnce({ granted: false });
    expect(await ensureSmsNotificationSetup()).toBe(false);
    notifications.getPermissionsAsync.mockResolvedValue({ granted: true });
    expect(await ensureSmsNotificationSetup()).toBe(true);
  });

  it.each(['ios', 'web'])('does no Android notification setup on %s', async (os) => {
    Object.defineProperty(Platform, 'OS', { configurable: true, get: () => os });
    expect(await ensureSmsNotificationSetup()).toBe(false);
    expect(notifications.getPermissionsAsync).not.toHaveBeenCalled();
    expect(notifications.setNotificationChannelAsync).not.toHaveBeenCalled();
  });

  it.each(['getPermissionsAsync', 'requestPermissionsAsync', 'setNotificationChannelAsync'] as const)(
    'reports a %s failure instead of claiming the channel is ready', async (method) => {
      if (method === 'requestPermissionsAsync') notifications.getPermissionsAsync.mockResolvedValue({ granted: false });
      notifications[method].mockRejectedValueOnce(new Error('Notification setup failed'));
      await expect(ensureSmsNotificationSetup()).rejects.toThrow('Notification setup failed');
    },
  );
});
