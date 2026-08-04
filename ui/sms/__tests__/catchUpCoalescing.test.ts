/**
 * Mirrors refreshCatchUp pendingCatchUp + syncInFlight coalescing in SmsProvider.
 */
function createCatchUpScheduler(holdSync?: Promise<void>) {
  let syncInFlight = false;
  let pendingCatchUp = false;
  let runs = 0;
  let maxInFlight = 0;
  let currentInFlight = 0;

  const refreshCatchUp = async (): Promise<void> => {
    if (syncInFlight) {
      pendingCatchUp = true;
      return;
    }
    syncInFlight = true;
    currentInFlight += 1;
    maxInFlight = Math.max(maxInFlight, currentInFlight);
    try {
      runs += 1;
      if (holdSync) await holdSync;
      else await Promise.resolve();
    } finally {
      syncInFlight = false;
      currentInFlight -= 1;
      if (pendingCatchUp) {
        pendingCatchUp = false;
        void refreshCatchUp();
      }
    }
  };

  return {
    refreshCatchUp,
    getRuns: () => runs,
    getMaxInFlight: () => maxInFlight,
  };
}

describe('catch-up coalescing (pendingCatchUp)', () => {
  it('defers a second refresh while sync is in flight and runs it after the first completes', async () => {
    let release!: () => void;
    const holdSync = new Promise<void>((resolve) => {
      release = resolve;
    });
    const scheduler = createCatchUpScheduler(holdSync);

    const first = scheduler.refreshCatchUp();
    await scheduler.refreshCatchUp();
    expect(scheduler.getRuns()).toBe(1);

    release();
    await first;
    await Promise.resolve();
    expect(scheduler.getRuns()).toBe(2);
  });

  it('coalesces multiple overlapping requests into one follow-up run', async () => {
    let release!: () => void;
    const holdSync = new Promise<void>((resolve) => {
      release = resolve;
    });
    const scheduler = createCatchUpScheduler(holdSync);

    const first = scheduler.refreshCatchUp();
    await scheduler.refreshCatchUp();
    await scheduler.refreshCatchUp();
    expect(scheduler.getRuns()).toBe(1);

    release();
    await first;
    await Promise.resolve();
    expect(scheduler.getRuns()).toBe(2);
  });

  it('never runs catch-up concurrently', async () => {
    let release!: () => void;
    const holdSync = new Promise<void>((resolve) => {
      release = resolve;
    });
    const scheduler = createCatchUpScheduler(holdSync);

    const first = scheduler.refreshCatchUp();
    await scheduler.refreshCatchUp();
    expect(scheduler.getMaxInFlight()).toBe(1);

    release();
    await first;
    await Promise.resolve();
    expect(scheduler.getMaxInFlight()).toBe(1);
  });
});
