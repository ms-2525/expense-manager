import {
  APP_PIN_BACKGROUND_GRACE_MS,
  reducePinLockOnAppStateChange,
} from '../appStateLock';

const grace = APP_PIN_BACKGROUND_GRACE_MS;

/**
 * Drive a sequence of AppState transitions (as RN fires them) and return
 * whether any step pulsed shouldLock=true, plus final stamp.
 */
function runSequence(
  steps: Array<{
    prev: string;
    next: string;
    nowMs: number;
  }>,
  pinEnabled = true,
) {
  let backgroundedAtMs: number | null = null;
  let locked = false;
  for (const step of steps) {
    const out = reducePinLockOnAppStateChange({
      pinEnabled,
      prev: step.prev,
      next: step.next,
      backgroundedAtMs,
      nowMs: step.nowMs,
    });
    backgroundedAtMs = out.backgroundedAtMs;
    if (out.shouldLock) locked = true;
  }
  return { locked, backgroundedAtMs };
}

describe('reducePinLockOnAppStateChange', () => {
  it('does not lock while app stays active (no AppState leave)', () => {
    // User stares at the app 60s without leaving — no transitions → no lock.
    const out = reducePinLockOnAppStateChange({
      pinEnabled: true,
      prev: 'active',
      next: 'active',
      backgroundedAtMs: null,
      nowMs: 60_000,
    });
    expect(out.shouldLock).toBe(false);
    expect(out.backgroundedAtMs).toBeNull();
  });

  it('does not lock on short real background under grace (iOS leave path)', () => {
    const t0 = 1_000;
    const { locked } = runSequence([
      { prev: 'active', next: 'inactive', nowMs: t0 },
      { prev: 'inactive', next: 'background', nowMs: t0 + 50 },
      { prev: 'background', next: 'inactive', nowMs: t0 + 5_000 },
      { prev: 'inactive', next: 'active', nowMs: t0 + 5_100 },
    ]);
    expect(locked).toBe(false);
  });

  it('locks after true background >= grace', () => {
    const t0 = 1_000;
    const { locked } = runSequence([
      { prev: 'active', next: 'inactive', nowMs: t0 },
      { prev: 'inactive', next: 'background', nowMs: t0 + 50 },
      { prev: 'background', next: 'active', nowMs: t0 + 50 + grace },
    ]);
    expect(locked).toBe(true);
  });

  it('does not lock on Android direct active→background under grace', () => {
    const t0 = 1_000;
    const { locked } = runSequence([
      { prev: 'active', next: 'background', nowMs: t0 },
      { prev: 'background', next: 'active', nowMs: t0 + grace - 1 },
    ]);
    expect(locked).toBe(false);
  });

  /**
   * User symptom: app still open / "in focus", they did not switch apps,
   * yet PIN appears after ~30s. RN fires active→inactive for notification
   * shade, control center, some system overlays, multi-window focus loss —
   * without ever entering `background`.
   */
  it('does NOT lock after inactive-only interruption ≥ grace (app still open)', () => {
    const t0 = 1_000;
    const { locked, backgroundedAtMs } = runSequence([
      { prev: 'active', next: 'inactive', nowMs: t0 },
      // User still sees Expense Manager underneath for 30s+
      { prev: 'inactive', next: 'active', nowMs: t0 + grace + 1 },
    ]);
    expect(locked).toBe(false);
    expect(backgroundedAtMs).toBeNull();
  });

  it('does not lock on brief inactive (pull notification shade and dismiss)', () => {
    const t0 = 1_000;
    const { locked } = runSequence([
      { prev: 'active', next: 'inactive', nowMs: t0 },
      { prev: 'inactive', next: 'active', nowMs: t0 + 2_000 },
    ]);
    expect(locked).toBe(false);
  });

  it('does not lock when PIN is off even after long background', () => {
    const t0 = 1_000;
    const { locked } = runSequence(
      [
        { prev: 'active', next: 'background', nowMs: t0 },
        { prev: 'background', next: 'active', nowMs: t0 + grace + 5_000 },
      ],
      false,
    );
    expect(locked).toBe(false);
  });

  it('fail-closed locks when returning from background with missing stamp', () => {
    const out = reducePinLockOnAppStateChange({
      pinEnabled: true,
      prev: 'background',
      next: 'active',
      backgroundedAtMs: null,
      nowMs: 50_000,
    });
    expect(out.shouldLock).toBe(true);
    expect(out.backgroundedAtMs).toBeNull();
  });

  it('keeps first background stamp across inactive flicker while backgrounded', () => {
    const t0 = 10_000;
    let backgroundedAtMs: number | null = null;
    let out = reducePinLockOnAppStateChange({
      pinEnabled: true,
      prev: 'active',
      next: 'background',
      backgroundedAtMs,
      nowMs: t0,
    });
    backgroundedAtMs = out.backgroundedAtMs;
    expect(backgroundedAtMs).toBe(t0);

    // Some devices flicker inactive while still backgrounded
    out = reducePinLockOnAppStateChange({
      pinEnabled: true,
      prev: 'background',
      next: 'inactive',
      backgroundedAtMs,
      nowMs: t0 + 100,
    });
    expect(out.backgroundedAtMs).toBe(t0);
    expect(out.shouldLock).toBe(false);

    out = reducePinLockOnAppStateChange({
      pinEnabled: true,
      prev: 'inactive',
      next: 'background',
      backgroundedAtMs: out.backgroundedAtMs,
      nowMs: t0 + 200,
    });
    // Must not reset the clock
    expect(out.backgroundedAtMs).toBe(t0);
  });
});

/**
 * Documents the OLD provider bug: treating `inactive` like background.
 * This harness mirrors pre-fix PinLockProvider stamping so we can prove
 * the symptom sequence would lock (feedback loop for the reported bug).
 */
describe('legacy inactive-as-background stamping (bug repro)', () => {
  function legacyReduce(input: {
    prev: string;
    next: string;
    pinEnabled: boolean;
    backgroundedAtMs: number | null;
    nowMs: number;
  }) {
    let backgroundedAtMs = input.backgroundedAtMs;
    let shouldLock = false;
    if (
      input.prev === 'active' &&
      (input.next === 'background' || input.next === 'inactive')
    ) {
      if (backgroundedAtMs == null) backgroundedAtMs = input.nowMs;
      return { backgroundedAtMs, shouldLock: false };
    }
    if (
      input.next === 'active' &&
      (input.prev === 'background' || input.prev === 'inactive')
    ) {
      shouldLock = shouldLockAfterBackgroundLegacy({
        pinEnabled: input.pinEnabled,
        backgroundedAtMs,
        nowMs: input.nowMs,
      });
      return { backgroundedAtMs: null, shouldLock };
    }
    return { backgroundedAtMs, shouldLock: false };
  }

  function shouldLockAfterBackgroundLegacy(input: {
    pinEnabled: boolean;
    backgroundedAtMs: number | null;
    nowMs: number;
  }) {
    if (!input.pinEnabled) return false;
    if (input.backgroundedAtMs == null) return true;
    return input.nowMs - input.backgroundedAtMs >= grace;
  }

  it('LEGACY BUG: inactive-only ≥ grace locks even though app never backgrounded', () => {
    const t0 = 1_000;
    let backgroundedAtMs: number | null = null;
    let locked = false;
    for (const step of [
      { prev: 'active', next: 'inactive', nowMs: t0 },
      { prev: 'inactive', next: 'active', nowMs: t0 + grace + 1 },
    ] as const) {
      const out = legacyReduce({
        ...step,
        pinEnabled: true,
        backgroundedAtMs,
      });
      backgroundedAtMs = out.backgroundedAtMs;
      if (out.shouldLock) locked = true;
    }
    // This is the user-visible bug: app still "open", OS only went inactive.
    expect(locked).toBe(true);
  });
});
