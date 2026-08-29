import {
  navigateSmsInboxAdd,
  releaseSmsInboxAddNavigate,
  __resetSmsInboxAddNavigateForTests,
} from '@/ui/sms/smsInboxAddNavigate';

describe('navigateSmsInboxAdd', () => {
  beforeEach(() => {
    __resetSmsInboxAddNavigateForTests();
  });

  it('pushes New once when Add is tapped twice for the same SMS', () => {
    const push = jest.fn();
    expect(navigateSmsInboxAdd('hash:abcd', undefined, push)).toBe(true);
    expect(navigateSmsInboxAdd('hash:abcd', undefined, push)).toBe(false);
    expect(push).toHaveBeenCalledTimes(1);
    expect(push).toHaveBeenCalledWith(
      '/transactions/new?smsFingerprint=hash%3Aabcd',
    );
  });

  it('does not stack a second New when a different SMS is tapped while one Add is open', () => {
    const push = jest.fn();
    navigateSmsInboxAdd('hash:a', undefined, push);
    expect(navigateSmsInboxAdd('hash:b', undefined, push)).toBe(false);
    expect(push).toHaveBeenCalledTimes(1);
  });

  it('allows Add again after the New screen is left', () => {
    const push = jest.fn();
    navigateSmsInboxAdd('hash:abcd', { accountId: 'acc-1' }, push);
    releaseSmsInboxAddNavigate();
    expect(navigateSmsInboxAdd('hash:abcd', { accountId: 'acc-1' }, push)).toBe(
      true,
    );
    expect(push).toHaveBeenCalledTimes(2);
  });
});
