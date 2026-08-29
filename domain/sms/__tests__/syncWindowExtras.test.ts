import {
  isInFullRescanDateWindow,
  FULL_RESCAN_DAYS,
} from '../syncWindow';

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
