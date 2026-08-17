import { createExclusiveActionLock } from '@/ui/recurring/exclusiveActionLock';

describe('createExclusiveActionLock', () => {
  it('rejects a second acquire until release', () => {
    const lock = createExclusiveActionLock();
    expect(lock.tryAcquire()).toBe(true);
    expect(lock.tryAcquire()).toBe(false);
    lock.release();
    expect(lock.tryAcquire()).toBe(true);
  });
});
