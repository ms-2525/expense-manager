import { computeVisibleCount } from '../OverflowPillRow';

describe('computeVisibleCount', () => {
  it('shows all when everything fits', () => {
    expect(computeVisibleCount(['Bank', 'Cash'], 400, null)).toBe(2);
  });

  it('reserves room for ellipsis when overflowing', () => {
    const labels = [
      'Bank',
      'Cash',
      'Wallet',
      'Credit card',
      'Investment',
      'Loan',
      'Crypto',
    ];
    const count = computeVisibleCount(labels, 220, null);
    expect(count).toBeGreaterThan(0);
    expect(count).toBeLessThan(labels.length);
  });

  it('returns 0 for empty width or empty list', () => {
    expect(computeVisibleCount(['Bank'], 0, null)).toBe(0);
    expect(computeVisibleCount([], 300, null)).toBe(0);
  });
});
