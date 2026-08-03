/**
 * Pure AppState → PIN lock decisions (ticket 12A).
 * Keeps PinLockProvider free of untestable transition math.
 *
 * Product rule (Settings copy): lock after ~30s **in the background**.
 * `inactive` is transitional (notification shade, control center, some dialogs)
 * and must not start the grace timer or force a lock by itself.
 */

import {
  APP_PIN_BACKGROUND_GRACE_MS,
  shouldLockAfterBackground,
} from './grace';

/** RN AppState statuses we care about (+ future-proof string). */
export type PinAppStateStatus =
  | 'active'
  | 'background'
  | 'inactive'
  | 'unknown'
  | 'extension'
  | string;

export type PinAppStateLockInput = {
  pinEnabled: boolean;
  prev: PinAppStateStatus;
  next: PinAppStateStatus;
  /** Wall-clock ms when we first entered a true background leave; null if none. */
  backgroundedAtMs: number | null;
  nowMs: number;
  graceMs?: number;
};

export type PinAppStateLockResult = {
  backgroundedAtMs: number | null;
  /** True when this transition should lock the session. */
  shouldLock: boolean;
};

/**
 * Reduce one AppState change into updated leave timestamp + lock pulse.
 *
 * Leave: stamp only when entering `background` (not mere `inactive`).
 * Return: evaluate grace only when becoming `active` again.
 */
export function reducePinLockOnAppStateChange(
  input: PinAppStateLockInput,
): PinAppStateLockResult {
  const { pinEnabled, prev, next, nowMs } = input;
  let backgroundedAtMs = input.backgroundedAtMs;

  // Entering true background: start (or keep) grace clock.
  if (next === 'background' && prev !== 'background') {
    if (backgroundedAtMs == null) {
      backgroundedAtMs = nowMs;
    }
    return { backgroundedAtMs, shouldLock: false };
  }

  // Becoming active: decide lock, then clear leave stamp.
  if (next === 'active' && prev !== 'active') {
    let shouldLock = false;
    if (pinEnabled) {
      if (backgroundedAtMs != null) {
        shouldLock = shouldLockAfterBackground({
          pinEnabled: true,
          backgroundedAtMs,
          nowMs,
          graceMs: input.graceMs,
        });
      } else if (prev === 'background') {
        // Missed leave stamp but OS says we were backgrounded — fail closed.
        shouldLock = true;
      }
      // prev === 'inactive' with no stamp: never truly backgrounded → stay unlocked.
    }
    return { backgroundedAtMs: null, shouldLock };
  }

  return { backgroundedAtMs, shouldLock: false };
}

/** Re-export grace constant for callers that only need the duration. */
export { APP_PIN_BACKGROUND_GRACE_MS };
