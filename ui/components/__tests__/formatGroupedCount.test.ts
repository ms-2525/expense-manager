import { formatGroupedCount } from '../CountCell';

describe('formatGroupedCount', () => {
  it('uses en-IN grouping', () => {
    expect(formatGroupedCount(0)).toBe('0');
    expect(formatGroupedCount(12)).toBe('12');
    expect(formatGroupedCount(10589)).toBe('10,589');
    expect(formatGroupedCount(100000)).toBe('1,00,000');
  });
});
