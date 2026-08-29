import { settingsCatchUpDoorOpens } from '../pendingCatchUpPaint';

describe('settingsCatchUpDoorOpens', () => {
  it('opens catch-up while the count has never succeeded (not a lying 0)', () => {
    expect(
      settingsCatchUpDoorOpens({ loadSucceeded: false, count: 0 }),
    ).toBe(true);
  });

  it('opens catch-up when the last good count is still pending', () => {
    expect(
      settingsCatchUpDoorOpens({ loadSucceeded: true, count: 3 }),
    ).toBe(true);
  });

  it('blocks the door only after a successful empty load', () => {
    expect(
      settingsCatchUpDoorOpens({ loadSucceeded: true, count: 0 }),
    ).toBe(false);
  });
});
