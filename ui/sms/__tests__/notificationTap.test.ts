/**
 * Tap → Add Transaction.
 * Inbox Add works because the candidate is already in React state.
 * Notification tap must still open the form when that tap launched the UI
 * (background worker posted the tray item; screens were not listening yet).
 */

import { Platform } from 'react-native';

import {
  addSmsNotificationResponseListener,
  consumeColdStartSmsNotificationTap,
  smsFingerprintFromNotificationResponse,
  __resetSmsNotificationDedupeForTests,
} from '@/ui/sms/notifications';

jest.mock('expo-notifications', () => ({
  addNotificationResponseReceivedListener: jest.fn(() => ({
    remove: jest.fn(),
  })),
  getLastNotificationResponseAsync: jest.fn(async () => null),
  clearLastNotificationResponse: jest.fn(),
}));

const Notifications = jest.requireMock('expo-notifications') as {
  addNotificationResponseReceivedListener: jest.Mock;
  getLastNotificationResponseAsync: jest.Mock;
  clearLastNotificationResponse: jest.Mock;
};

function tapResponse(
  data: Record<string, unknown>,
  identifier = 'sms-candidate:dev:42',
) {
  return {
    notification: {
      request: {
        identifier,
        content: { data },
      },
    },
  };
}

describe('SMS notification tap routing', () => {
  const originalOs = Platform.OS;

  beforeEach(() => {
    __resetSmsNotificationDedupeForTests();
    Notifications.addNotificationResponseReceivedListener.mockClear();
    Notifications.getLastNotificationResponseAsync.mockReset();
    Notifications.getLastNotificationResponseAsync.mockResolvedValue(null);
    Notifications.clearLastNotificationResponse.mockClear();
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

  it('reads the SMS id from payload', () => {
    expect(
      smsFingerprintFromNotificationResponse(
        tapResponse({ smsFingerprint: 'dev:42' }),
      ),
    ).toBe('dev:42');
  });

  it('reads the SMS id from the tray identifier when payload is missing', () => {
    expect(
      smsFingerprintFromNotificationResponse(
        tapResponse({}, 'sms-candidate:hash:abcd'),
      ),
    ).toBe('hash:abcd');
  });

  it('ignores a card-reminder tap', () => {
    expect(
      smsFingerprintFromNotificationResponse(
        tapResponse({ route: 'cards' }, 'card-payment-reminder:daily'),
      ),
    ).toBeNull();
  });

  it('opens Add when a tap arrives after the listener is attached', () => {
    const onFingerprint = jest.fn();
    addSmsNotificationResponseListener(onFingerprint);
    const listener =
      Notifications.addNotificationResponseReceivedListener.mock.calls[0]![0];
    listener(tapResponse({ smsFingerprint: 'dev:42' }));
    expect(onFingerprint).toHaveBeenCalledWith('dev:42');
    expect(Notifications.clearLastNotificationResponse).toHaveBeenCalled();
  });

  it('does nothing when the tap has no SMS id (app just comes to front)', () => {
    const onFingerprint = jest.fn();
    addSmsNotificationResponseListener(onFingerprint);
    const listener =
      Notifications.addNotificationResponseReceivedListener.mock.calls[0]![0];
    listener(tapResponse({}, 'unrelated-notification'));
    expect(onFingerprint).not.toHaveBeenCalled();
  });

  it('opens Add from the tap that launched the app (last response)', async () => {
    Notifications.getLastNotificationResponseAsync.mockResolvedValue(
      tapResponse({ smsFingerprint: 'dev:42' }),
    );
    const onFingerprint = jest.fn();
    addSmsNotificationResponseListener(onFingerprint);
    await consumeColdStartSmsNotificationTap(onFingerprint);
    expect(onFingerprint).toHaveBeenCalledWith('dev:42');
    expect(Notifications.clearLastNotificationResponse).toHaveBeenCalled();
  });

  it('does not open Add twice for the same launch tap (listener + last response)', async () => {
    const response = tapResponse({ smsFingerprint: 'dev:42' });
    Notifications.getLastNotificationResponseAsync.mockResolvedValue(response);
    const onFingerprint = jest.fn();
    addSmsNotificationResponseListener(onFingerprint);
    const listener =
      Notifications.addNotificationResponseReceivedListener.mock.calls[0]![0];
    listener(response);
    await consumeColdStartSmsNotificationTap(onFingerprint);
    expect(onFingerprint).toHaveBeenCalledTimes(1);
  });

  it('ignores a last response that is not an SMS tap', async () => {
    Notifications.getLastNotificationResponseAsync.mockResolvedValue(
      tapResponse({ route: 'cards' }, 'card-payment-reminder:daily'),
    );
    const onFingerprint = jest.fn();
    await consumeColdStartSmsNotificationTap(onFingerprint);
    expect(onFingerprint).not.toHaveBeenCalled();
    expect(Notifications.clearLastNotificationResponse).not.toHaveBeenCalled();
  });

  it('does not consume last tap off Android', async () => {
    Object.defineProperty(Platform, 'OS', {
      configurable: true,
      get: () => 'ios',
    });
    Notifications.getLastNotificationResponseAsync.mockResolvedValue(
      tapResponse({ smsFingerprint: 'dev:42' }),
    );
    const onFingerprint = jest.fn();
    await consumeColdStartSmsNotificationTap(onFingerprint);
    expect(onFingerprint).not.toHaveBeenCalled();
    expect(
      Notifications.getLastNotificationResponseAsync,
    ).not.toHaveBeenCalled();
  });
});
