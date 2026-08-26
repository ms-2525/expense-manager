import { billTrackerSourceCyclePaint } from '../ui/sourceCyclePaint';

describe('billTrackerSourceCyclePaint', () => {
  it('labels the current source with its hub total', () => {
    expect(billTrackerSourceCyclePaint('all', 3, 2)).toEqual({
      label: 'All',
      count: 5,
      accessibilityLabel: 'All, 5. Cycles All, Accounts, Trackers.',
      tone: 'blue',
    });
    expect(billTrackerSourceCyclePaint('accounts', 3, 2)).toMatchObject({
      label: 'Accounts',
      count: 3,
      tone: 'blue',
    });
    expect(billTrackerSourceCyclePaint('trackers', 3, 2)).toMatchObject({
      label: 'Trackers',
      count: 2,
      tone: 'purple',
    });
  });

  it('keeps zero counts so an empty hub still shows the cycle', () => {
    expect(billTrackerSourceCyclePaint('all', 0, 0).count).toBe(0);
  });
});
