import {
  cycleBillTrackerSourceFilter,
  isBillTrackerSourceFilter,
} from '../domain/sourceFilter';

describe('isBillTrackerSourceFilter', () => {
  it('guards unknown keys', () => {
    expect(isBillTrackerSourceFilter('all')).toBe(true);
    expect(isBillTrackerSourceFilter('accounts')).toBe(true);
    expect(isBillTrackerSourceFilter('trackers')).toBe(true);
    expect(isBillTrackerSourceFilter('paid')).toBe(false);
  });
});

describe('cycleBillTrackerSourceFilter', () => {
  it('advances All → Accounts → Trackers → All', () => {
    expect(cycleBillTrackerSourceFilter('all')).toBe('accounts');
    expect(cycleBillTrackerSourceFilter('accounts')).toBe('trackers');
    expect(cycleBillTrackerSourceFilter('trackers')).toBe('all');
  });
});
