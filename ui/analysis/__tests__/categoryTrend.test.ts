import type { AnalysisPeriod } from '@/domain/analysis';

import { categoryTrendContentWidth, categoryTrendGeometry, categoryTrendPoints } from '../categoryTrend';

const period = (startIso: string, label: string): AnalysisPeriod => ({
  startIso,
  endIso: startIso,
  label,
  range: label,
});

const points = (...amounts: number[]) =>
  categoryTrendPoints(
    amounts.map((_, i) => period(`2026-0${i + 1}-01`, `P${i}`)),
    amounts,
  );

describe('categoryTrendPoints', () => {
  it('makes one point per period; a missing amount is zero', () => {
    const built = categoryTrendPoints(
      [period('2026-09-01', 'Sep'), period('2026-08-01', 'Aug')],
      [-1200],
    );
    expect(built).toEqual([
      { key: '2026-09-01', label: 'Sep', amountMinor: -1200 },
      { key: '2026-08-01', label: 'Aug', amountMinor: 0 },
    ]);
  });
});

describe('categoryTrendContentWidth', () => {
  it('fills the viewport when the window fits', () => {
    expect(categoryTrendContentWidth(320, 2, 104)).toBe(320);
  });

  it('widens to one min cell per period so long windows scroll', () => {
    expect(categoryTrendContentWidth(150, 3, 104)).toBe(312);
  });

  it('is 0 before measurement and the viewport with no periods', () => {
    expect(categoryTrendContentWidth(0, 12, 104)).toBe(0);
    expect(categoryTrendContentWidth(320, 0, 104)).toBe(320);
  });
});

describe('categoryTrendGeometry', () => {
  it('returns nothing without points or width', () => {
    expect(categoryTrendGeometry([], 300, 132)).toEqual({
      dots: [],
      linePath: '',
      zeroY: null,
    });
    expect(categoryTrendGeometry(points(-1), 0, 132).dots).toEqual([]);
  });

  it('draws dots in equal cells and a path for 2+ points', () => {
    const geometry = categoryTrendGeometry(points(0, 100), 300, 132, 12);
    expect(geometry.dots.map((d) => d.x)).toEqual([75, 225]);
    expect(geometry.dots.map((d) => d.y)).toEqual([120, 12]);
    expect(geometry.linePath).toBe('M75 120 L225 12');
    expect(geometry.zeroY).toBeNull();
  });

  it('single point: centred dot, no path', () => {
    const geometry = categoryTrendGeometry(points(500), 300, 132, 12);
    expect(geometry.dots).toEqual([{ key: '2026-01-01', x: 150, y: 66 }]);
    expect(geometry.linePath).toBe('');
  });

  it('flat series: zeros sit on the bottom line, equal non-zero centres', () => {
    expect(categoryTrendGeometry(points(0, 0), 300, 132, 12).dots.map((d) => d.y))
      .toEqual([120, 120]);
    expect(categoryTrendGeometry(points(40, 40), 300, 132, 12).dots.map((d) => d.y))
      .toEqual([66, 66]);
  });

  it('crossing zero adds a baseline; one-sided ranges do not', () => {
    const mixed = categoryTrendGeometry(points(-50, 100), 300, 132, 12);
    expect(mixed.zeroY).toBe(84);
    expect(categoryTrendGeometry(points(-50, -10), 300, 132, 12).zeroY).toBeNull();
    expect(categoryTrendGeometry(points(10, 50), 300, 132, 12).zeroY).toBeNull();
  });
});
