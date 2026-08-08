import {
  catchUpWindowStart,
  isInFullRescanDateWindow,
  FULL_RESCAN_DAYS,
} from '../syncWindow';

describe('catchUpWindowStart', () => {
  it('returns null when never synced', () => {
    expect(catchUpWindowStart(null)).toBeNull();
  });

  it('subtracts 15 minute overlap from last sync', () => {
    const start = catchUpWindowStart('2026-08-01T10:00:00.000Z');
    expect(start).not.toBeNull();
    expect(start!.toISOString()).toBe('2026-08-01T09:45:00.000Z');
  });
});

describe('isInFullRescanDateWindow', () => {
  const now = new Date('2026-08-01T12:00:00.000Z');

  it('includes messages within FULL_RESCAN_DAYS', () => {
    expect(
      isInFullRescanDateWindow('2026-07-15T00:00:00.000Z', now),
    ).toBe(true);
    expect(FULL_RESCAN_DAYS).toBe(90);
  });

  it('excludes messages older than the window', () => {
    expect(
      isInFullRescanDateWindow('2026-04-01T00:00:00.000Z', now),
    ).toBe(false);
  });
});
