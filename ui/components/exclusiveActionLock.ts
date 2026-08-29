/**
 * Synchronous mutex for Save / Accept / Confirm.
 * React `saving` / `busy` only updates after paint — this blocks a second
 * tap in the same render. One helper; do not invent a second lock.
 */

export type ExclusiveAction = () => void | Promise<void>;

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

/** Run `action` if the lock is free; always release when it settles. */
export async function runExclusiveAction(
  lock: ExclusiveActionLock,
  action: ExclusiveAction,
): Promise<boolean> {
  if (!lock.tryAcquire()) return false;
  try {
    const result = action();
    // Do not `await` a sync return — that would yield a microtask and leave
    // the lock held, so Cancel then Save in the same test/tick would collide.
    if (result != null && typeof (result as Promise<void>).then === 'function') {
      await result;
    }
    return true;
  } finally {
    lock.release();
  }
}

/** Press handler that ignores a second tap until `action` settles. */
export function pressExclusive(
  lock: ExclusiveActionLock,
  action: ExclusiveAction | undefined,
): (() => void) | undefined {
  if (!action) return undefined;
  return () => {
    void runExclusiveAction(lock, action);
  };
}
