import { Platform } from 'react-native';

import {
  ANDROID_TRAY_NOTIFICATION_COLOR,
  __resetAndroidTrayNotificationPresentationForTests,
} from '@/ui/notifications/androidTray';
import {
  CARD_PAYMENT_REMINDER_CHANNEL_ID,
  CARD_PAYMENT_REMINDER_NOTIFICATION_ID,
  CARD_PAYMENT_REMINDER_ROUTE_KEY,
  scheduleCardPaymentReminderDaily,
  scheduleCardStatementGeneratedOneshot,
  cardStatementGeneratedId,
} from '@/ui/cards/notifications';

jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => ({})),
  scheduleNotificationAsync: jest.fn(async () => 'id'),
  cancelScheduledNotificationAsync: jest.fn(async () => undefined),
  getAllScheduledNotificationsAsync: jest.fn(async () => []),
  getLastNotificationResponseAsync: jest.fn(async () => null),
  addNotificationResponseReceivedListener: jest.fn(() => ({
    remove: jest.fn(),
  })),
  AndroidImportance: { HIGH: 4 },
  AndroidNotificationPriority: { MAX: 'max' },
  SchedulableTriggerInputTypes: { DAILY: 'daily', DATE: 'date' },
}));

const Notifications = jest.requireMock('expo-notifications') as {
  setNotificationHandler: jest.Mock;
  setNotificationChannelAsync: jest.Mock;
  scheduleNotificationAsync: jest.Mock;
};

describe('card payment reminder notifications', () => {
  const originalOs = Platform.OS;

  beforeEach(() => {
    __resetAndroidTrayNotificationPresentationForTests();
    Notifications.setNotificationHandler.mockClear();
    Notifications.setNotificationChannelAsync.mockClear();
    Notifications.scheduleNotificationAsync.mockClear();
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' });
  });

  afterAll(() => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: originalOs });
  });

  it('schedules daily tray with shared accent color and cards tap route', async () => {
    await scheduleCardPaymentReminderDaily({
      title: 'Card payment pending',
      body: 'HDFC Platinum · ₹4,500.00',
      hour: 9,
      minute: 0,
    });

    expect(Notifications.setNotificationHandler).toHaveBeenCalledTimes(1);
    expect(Notifications.setNotificationChannelAsync).toHaveBeenCalledWith(
      CARD_PAYMENT_REMINDER_CHANNEL_ID,
      expect.objectContaining({ name: 'Card payment reminders' }),
    );
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        identifier: CARD_PAYMENT_REMINDER_NOTIFICATION_ID,
        content: expect.objectContaining({
          title: 'Card payment pending',
          data: { route: CARD_PAYMENT_REMINDER_ROUTE_KEY },
          channelId: CARD_PAYMENT_REMINDER_CHANNEL_ID,
          color: ANDROID_TRAY_NOTIFICATION_COLOR,
        }),
        trigger: expect.objectContaining({
          hour: 9,
          minute: 0,
        }),
      }),
    );
  });

  it('schedules statement-generated at clock + 5 seconds, per card', async () => {
    await scheduleCardStatementGeneratedOneshot({
      accountId: 'cc-17',
      fireIso: '2099-08-18',
      title: 'Statement generated',
      body: 'HDFC — new statement ready',
      hour: 10,
      minute: 0,
    });
    const call = Notifications.scheduleNotificationAsync.mock.calls[0]?.[0] as {
      identifier: string;
      trigger: { type: string; date: Date };
    };
    expect(call.identifier).toBe(cardStatementGeneratedId('cc-17', '2099-08-18'));
    expect(call.trigger.type).toBe('date');
    expect(call.trigger.date.getSeconds()).toBe(5);
    expect(call.trigger.date.getHours()).toBe(10);
    expect(call.trigger.date.getMinutes()).toBe(0);
  });

  it('no-ops off Android', async () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'ios' });
    await scheduleCardPaymentReminderDaily({
      title: 'Card payment pending',
      body: 'x',
      hour: 9,
      minute: 0,
    });
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });
});
