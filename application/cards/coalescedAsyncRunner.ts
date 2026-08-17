/**
 * Burst-coalesce an async side effect (e.g. native notification reschedule).
 * trigger() waits; flushNow() runs immediately (use when JS may freeze soon).
 */

export type CoalescedAsyncRunner = {
  trigger: () => void;
  flushNow: () => Promise<void>;
  cancel: () => void;
};

export function createCoalescedAsyncRunner(
  run: () => Promise<void>,
  waitMs: number,
): CoalescedAsyncRunner {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let inFlight: Promise<void> | null = null;
  let rerun = false;

  const clearTimer = (): void => {
    if (timer === null) return;
    clearTimeout(timer);
    timer = null;
  };

  const execute = (): Promise<void> => {
    if (inFlight) {
      rerun = true;
      return inFlight;
    }

    const cycle = (async () => {
      try {
        await run();
      } finally {
        inFlight = null;
        if (rerun) {
          rerun = false;
          await execute();
        }
      }
    })();
    inFlight = cycle;
    return cycle;
  };

  return {
    trigger() {
      clearTimer();
      if (inFlight) {
        rerun = true;
        return;
      }
      timer = setTimeout(() => {
        timer = null;
        void execute();
      }, waitMs);
    },
    flushNow() {
      clearTimer();
      return execute();
    },
    cancel() {
      clearTimer();
      rerun = false;
    },
  };
}
