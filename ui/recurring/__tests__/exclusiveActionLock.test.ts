import {
  createExclusiveActionLock,
  runExclusiveAction,
} from '@/ui/components/exclusiveActionLock';

describe('createExclusiveActionLock', () => {
  it('rejects a second acquire until release', () => {
    const lock = createExclusiveActionLock();
    expect(lock.tryAcquire()).toBe(true);
    expect(lock.tryAcquire()).toBe(false);
    lock.release();
    expect(lock.tryAcquire()).toBe(true);
  });
});

describe('runExclusiveAction', () => {
  it('runs two sync actions back to back (releases without a microtask)', async () => {
    const lock = createExclusiveActionLock();
    const calls: string[] = [];
    expect(await runExclusiveAction(lock, () => { calls.push('a'); })).toBe(
      true,
    );
    expect(await runExclusiveAction(lock, () => { calls.push('b'); })).toBe(
      true,
    );
    expect(calls).toEqual(['a', 'b']);
  });

  it('ignores a second call until the first action settles', async () => {
    const lock = createExclusiveActionLock();
    let release!: () => void;
    const first = runExclusiveAction(
      lock,
      () =>
        new Promise<void>((resolve) => {
          release = resolve;
        }),
    );
    const second = runExclusiveAction(lock, async () => {
      throw new Error('second tap must not run');
    });
    expect(await second).toBe(false);
    release();
    expect(await first).toBe(true);
    const third = runExclusiveAction(lock, async () => undefined);
    expect(await third).toBe(true);
  });
});
