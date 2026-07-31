import { computeVisibleCount } from '../overflowPillVisibleCount';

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

  it('honours maxVisible hard cap (cashback: 4 chips + None)', () => {
    const labels = ['1%', '2%', '3%', '4%', '5%'];
    expect(
      computeVisibleCount(labels, 400, null, { maxVisible: 4 }),
    ).toBe(4);
  });

  it('subtracts reservedLeading (None pill) from available width', () => {
    const labels = ['1%', '2%', '3%', '4%', '5%'];
    // Wide reserved leading leaves almost no room for options.
    const count = computeVisibleCount(labels, 120, null, {
      reservedLeading: 100,
    });
    expect(count).toBeLessThan(labels.length);
    expect(count).toBeGreaterThanOrEqual(1);
  });
});
