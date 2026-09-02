import {
  ANDROID_TRAY_NOTIFICATION_COLOR,
  ensureAndroidTrayNotificationPresentation,
  __resetAndroidTrayNotificationPresentationForTests,
} from '@/ui/notifications/androidTray';

jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  AndroidNotificationPriority: { MAX: 'max' },
}));

const Notifications = jest.requireMock('expo-notifications') as {
  setNotificationHandler: jest.Mock;
};

describe('androidTray', () => {
  beforeEach(() => {
    __resetAndroidTrayNotificationPresentationForTests();
    Notifications.setNotificationHandler.mockClear();
  });

  it('exports the tray accent used by app.json / SMS plugin', () => {
    expect(ANDROID_TRAY_NOTIFICATION_COLOR).toBe('#00B4FF');
  });

  it('installs the foreground presentation handler only once', () => {
    ensureAndroidTrayNotificationPresentation();
    ensureAndroidTrayNotificationPresentation();
    expect(Notifications.setNotificationHandler).toHaveBeenCalledTimes(1);
  });

  it('asks Android to heads-up (max priority) so a later SMS can still peek', async () => {
    ensureAndroidTrayNotificationPresentation();
    const handler = Notifications.setNotificationHandler.mock.calls[0]![0] as {
      handleNotification: () => Promise<{
        priority?: string;
        shouldShowBanner: boolean;
        shouldShowList: boolean;
      }>;
    };
    const behavior = await handler.handleNotification();
    expect(behavior.priority).toBe('max');
    expect(behavior.shouldShowBanner).toBe(true);
    expect(behavior.shouldShowList).toBe(true);
  });
});
