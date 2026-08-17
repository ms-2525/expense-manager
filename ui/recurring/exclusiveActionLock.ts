/**
 * Synchronous mutex for catch-up Accept / Cancel.
 * React `busyKey` only updates after paint — this blocks a second tap in the
 * same render.
 */
export type ExclusiveActionLock = {
  tryAcquire: () => boolean;
  release: () => void;
};

export function createExclusiveActionLock(): ExclusiveActionLock {
  let held = false;
  return {
    tryAcquire() {
      if (held) return false;
      held = true;
      return true;
    },
    release() {
      held = false;
    },
  };
}
