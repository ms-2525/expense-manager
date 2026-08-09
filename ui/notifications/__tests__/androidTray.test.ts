import {
  ANDROID_TRAY_NOTIFICATION_COLOR,
  ensureAndroidTrayNotificationPresentation,
  __resetAndroidTrayNotificationPresentationForTests,
} from '@/ui/notifications/androidTray';

jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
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
});
