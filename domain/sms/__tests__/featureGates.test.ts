import { shouldNotifyLiveSms } from '../featureGates';

describe('shouldNotifyLiveSms', () => {
  const candidate = { amountMinor: 10000 };

  it('returns false when parsing is off', () => {
    expect(
      shouldNotifyLiveSms(
        { parsingEnabled: false, liveNotificationsEnabled: true },
        candidate,
      ),
    ).toBe(false);
  });

  it('returns false when live notifications are off', () => {
    expect(
      shouldNotifyLiveSms(
        { parsingEnabled: true, liveNotificationsEnabled: false },
        candidate,
      ),
    ).toBe(false);
  });

  it('returns false when candidate has no amount', () => {
    expect(
      shouldNotifyLiveSms(
        { parsingEnabled: true, liveNotificationsEnabled: true },
        { amountMinor: null },
      ),
    ).toBe(false);
  });

  it('returns true when parsing, live, and amount are all present', () => {
    expect(
      shouldNotifyLiveSms(
        { parsingEnabled: true, liveNotificationsEnabled: true },
        candidate,
      ),
    ).toBe(true);
  });
});
