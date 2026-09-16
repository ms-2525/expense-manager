import {
  buildSmsAddHref,
  canOpenSmsAddAfterNotificationTap,
  peekSmsNotificationTap,
  rememberSmsNotificationTap,
  smsNotificationTapBodyFor,
  subscribeSmsNotificationTapRemembered,
  takeSmsNotificationTap,
  __resetSmsNotificationTapForTests,
} from '@/ui/sms/smsNotificationTap';

describe('sms notification tap queue', () => {
  beforeEach(() => {
    __resetSmsNotificationTapForTests();
  });

  it('notifies subscribers when a tap is remembered', () => {
    const seen: string[] = [];
    const stop = subscribeSmsNotificationTapRemembered(() => {
      seen.push(peekSmsNotificationTap() ?? '');
    });
    rememberSmsNotificationTap('hash:live');
    expect(seen).toEqual(['hash:live']);
    stop();
  });

  it('builds Add transaction href from the SMS id', () => {
    expect(buildSmsAddHref('dev:42')).toBe(
      '/transactions/new?smsFingerprint=dev%3A42',
    );
  });

  it('adds account and transfer flags when inbox passes them', () => {
    expect(
      buildSmsAddHref('hash:abcd', { accountId: 'acc-1', transfer: true }),
    ).toBe(
      '/transactions/new?smsFingerprint=hash%3Aabcd&accountId=acc-1&smsTransfer=1',
    );
  });

  it('keeps the SMS body when the React queue repeats the same tap id', () => {
    rememberSmsNotificationTap('hash:live', 'INR 100 debited');
    rememberSmsNotificationTap('hash:live');
    expect(smsNotificationTapBodyFor('hash:live')).toBe('INR 100 debited');
    expect(takeSmsNotificationTap()).toBe('hash:live');
    expect(smsNotificationTapBodyFor('hash:live')).toBe('INR 100 debited');
  });

  it('remembers the tap across a cancelled React callback', () => {
    rememberSmsNotificationTap('dev:42');
    expect(peekSmsNotificationTap()).toBe('dev:42');
    expect(takeSmsNotificationTap()).toBe('dev:42');
    expect(peekSmsNotificationTap()).toBeNull();
  });

  it('keeps the later tap when two notifications are clicked', () => {
    rememberSmsNotificationTap('dev:1');
    rememberSmsNotificationTap('dev:2');
    expect(takeSmsNotificationTap()).toBe('dev:2');
  });

  it('does not open Add until the inbox is ready', () => {
    const base = {
      fingerprint: 'dev:42',
      userId: 'user-1',
      featureAvailable: true,
    };
    expect(
      canOpenSmsAddAfterNotificationTap({ ...base, inboxReady: false }),
    ).toBe(false);
    expect(
      canOpenSmsAddAfterNotificationTap({ ...base, inboxReady: true }),
    ).toBe(true);
  });

  it('does not open Add while a refresh is still looking for that SMS', () => {
    expect(
      canOpenSmsAddAfterNotificationTap({
        fingerprint: 'hash:live',
        userId: 'user-1',
        featureAvailable: true,
        inboxReady: true,
        candidateFound: false,
        inboxRefreshing: true,
      }),
    ).toBe(false);
    expect(
      canOpenSmsAddAfterNotificationTap({
        fingerprint: 'hash:live',
        userId: 'user-1',
        featureAvailable: true,
        inboxReady: true,
        candidateFound: true,
        inboxRefreshing: true,
      }),
    ).toBe(true);
  });

  it('does not open Add before the user session exists', () => {
    expect(
      canOpenSmsAddAfterNotificationTap({
        fingerprint: 'dev:42',
        userId: null,
        featureAvailable: true,
        inboxReady: true,
      }),
    ).toBe(false);
  });
});
