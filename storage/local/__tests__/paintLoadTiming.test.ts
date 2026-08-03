import {
  isPaintLoadTimingEnabled,
  setPaintLoadTimingEnabled,
  withPaintLoadTiming,
} from '../paintLoadTiming';

describe('paintLoadTiming', () => {
  afterEach(() => {
    setPaintLoadTimingEnabled(false);
  });

  it('is off by default and returns fn result', async () => {
    expect(isPaintLoadTimingEnabled()).toBe(false);
    const value = await withPaintLoadTiming('test', async () => 42);
    expect(value).toBe(42);
  });

  it('still returns result when enabled', async () => {
    setPaintLoadTimingEnabled(true);
    expect(isPaintLoadTimingEnabled()).toBe(true);
    const value = await withPaintLoadTiming('test-on', async () => 'ok');
    expect(value).toBe('ok');
  });
});
