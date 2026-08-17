import { createCoalescedAsyncRunner } from '../coalescedAsyncRunner';

describe('createCoalescedAsyncRunner', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('coalesces burst trigger()s into one run after waitMs', async () => {
    const run = jest.fn(async () => undefined);
    const runner = createCoalescedAsyncRunner(run, 400);

    runner.trigger();
    runner.trigger();
    runner.trigger();
    expect(run).not.toHaveBeenCalled();

    await jest.advanceTimersByTimeAsync(399);
    expect(run).not.toHaveBeenCalled();

    await jest.advanceTimersByTimeAsync(1);
    expect(run).toHaveBeenCalledTimes(1);
    runner.cancel();
  });

  it('flushNow runs immediately and cancels a pending trigger', async () => {
    const run = jest.fn(async () => undefined);
    const runner = createCoalescedAsyncRunner(run, 400);

    runner.trigger();
    await runner.flushNow();
    expect(run).toHaveBeenCalledTimes(1);

    await jest.advanceTimersByTimeAsync(400);
    expect(run).toHaveBeenCalledTimes(1);
    runner.cancel();
  });

  it('queues one follow-up when triggered during an in-flight run', async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const run = jest.fn(async () => {
      await gate;
    });
    const runner = createCoalescedAsyncRunner(run, 400);

    const first = runner.flushNow();
    runner.trigger();
    runner.trigger();
    expect(run).toHaveBeenCalledTimes(1);

    release();
    await first;
    expect(run).toHaveBeenCalledTimes(2);
    runner.cancel();
  });

  it('cancel drops a pending trigger', async () => {
    const run = jest.fn(async () => undefined);
    const runner = createCoalescedAsyncRunner(run, 400);
    runner.trigger();
    runner.cancel();
    await jest.advanceTimersByTimeAsync(400);
    expect(run).not.toHaveBeenCalled();
  });
});
