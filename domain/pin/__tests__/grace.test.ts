import {
  APP_PIN_BACKGROUND_GRACE_MS,
  shouldLockAfterBackground,
} from '@/domain/pin';

describe('shouldLockAfterBackground', () => {
  const grace = APP_PIN_BACKGROUND_GRACE_MS;

  it('exports 30 second grace', () => {
    expect(APP_PIN_BACKGROUND_GRACE_MS).toBe(30_000);
  });

  it('does not lock when PIN is off', () => {
    expect(
      shouldLockAfterBackground({
        pinEnabled: false,
        backgroundedAtMs: 1_000,
        nowMs: 1_000 + grace + 1,
      }),
    ).toBe(false);
  });

  it('locks when background timestamp is missing (fail closed)', () => {
    expect(
      shouldLockAfterBackground({
        pinEnabled: true,
        backgroundedAtMs: null,
        nowMs: 5_000,
      }),
    ).toBe(true);
  });

  it('does not lock when away shorter than grace', () => {
    expect(
      shouldLockAfterBackground({
        pinEnabled: true,
        backgroundedAtMs: 10_000,
        nowMs: 10_000 + grace - 1,
      }),
    ).toBe(false);
  });

  it('locks when away exactly grace or longer', () => {
    expect(
      shouldLockAfterBackground({
        pinEnabled: true,
        backgroundedAtMs: 10_000,
        nowMs: 10_000 + grace,
      }),
    ).toBe(true);
    expect(
      shouldLockAfterBackground({
        pinEnabled: true,
        backgroundedAtMs: 10_000,
        nowMs: 10_000 + grace + 5_000,
      }),
    ).toBe(true);
  });
});
