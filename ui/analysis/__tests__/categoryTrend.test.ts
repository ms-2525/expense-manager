import type { AnalysisPeriod } from '@/domain/analysis';

import {
  categoryTrendAxisScale,
  categoryTrendContentWidth,
  categoryTrendGeometry,
  categoryTrendPoints,
  formatCategoryTrendAxisAmount,
} from '../categoryTrend';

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

describe('formatCategoryTrendAxisAmount', () => {
  it.each([
    [0, '0'],
    [100, '1'],
    [50, '0.5'],
    [50_000, '500'],
    [99_900, '999'],
    [100_000, '1k'],
    [150_000, '1.5k'],
    [200_000, '2k'],
    [250_000, '2.5k'],
    [1_00_000 * 100, '100k'],
    [1_50_000 * 100, '150k'],
    [1_00_00_000 * 100, '10000k'],
    [-200_000, '-2k'],
    [-1_00_000 * 100, '-100k'],
    [Number.NaN, '0'],
    [Number.POSITIVE_INFINITY, '0'],
  ] as const)('formats %s as %s', (minor, label) => {
    expect(formatCategoryTrendAxisAmount(minor)).toBe(label);
  });
});

describe('categoryTrendAxisScale', () => {
  it('is a single 0 tick when the series is empty-zero', () => {
    expect(categoryTrendAxisScale(0, 0)).toEqual({
      minMinor: 0,
      maxMinor: 0,
      ticksMinor: [0],
    });
  });

  it('frames a flat non-zero series from 0', () => {
    const scale = categoryTrendAxisScale(200_000, 200_000);
    expect(scale.minMinor).toBe(0);
    expect(scale.maxMinor).toBeGreaterThanOrEqual(200_000);
    expect(scale.ticksMinor[0]).toBe(0);
    expect(scale.ticksMinor).toContain(200_000);
  });

  it('snaps to thousand-rupee steps so labels read 2k / 100k', () => {
    const scale = categoryTrendAxisScale(200_000, 1_00_000 * 100);
    expect(scale.ticksMinor[0]).toBe(0);
    expect(scale.ticksMinor[scale.ticksMinor.length - 1]).toBe(1_00_000 * 100);
    expect(scale.ticksMinor.map(formatCategoryTrendAxisAmount)).toEqual([
      '0',
      '50k',
      '100k',
    ]);
  });

  it('keeps rupee steps under ₹1,000 so small amounts are not 0k', () => {
    const scale = categoryTrendAxisScale(0, 80_000);
    expect(scale.ticksMinor.map(formatCategoryTrendAxisAmount)).toEqual([
      '0',
      '200',
      '400',
      '600',
      '800',
    ]);
  });

  it('swaps inverted ends and treats non-finite as 0', () => {
    expect(categoryTrendAxisScale(200_000, 0).minMinor).toBe(0);
    expect(categoryTrendAxisScale(Number.NaN, 100).ticksMinor).toEqual([0]);
  });
});

describe('categoryTrendGeometry', () => {
  it('returns nothing without points or width', () => {
    expect(categoryTrendGeometry([], 300, 132)).toEqual({
      dots: [],
      linePath: '',
      zeroY: null,
      yTicks: [],
      xAxisY: 0,
    });
    expect(categoryTrendGeometry(points(-1), 0, 132).dots).toEqual([]);
  });

  it('draws dots in equal cells and a path for 2+ points', () => {
    const geometry = categoryTrendGeometry(points(0, 100), 300, 132, 12);
    expect(geometry.dots.map((d) => d.x)).toEqual([75, 225]);
    expect(geometry.dots.map((d) => d.y)).toEqual([120, 12]);
    expect(geometry.linePath).toBe('M75 120 L225 12');
    expect(geometry.zeroY).toBeNull();
    expect(geometry.xAxisY).toBe(120);
    expect(geometry.yTicks.map((t) => t.label)).toEqual(['0', '1']);
  });

  it('single point: framed from 0, no path', () => {
    const geometry = categoryTrendGeometry(points(500), 300, 132, 12);
    expect(geometry.dots[0]?.x).toBe(150);
    expect(geometry.dots[0]?.y).toBeLessThan(geometry.xAxisY);
    expect(geometry.linePath).toBe('');
    expect(geometry.yTicks[0]?.label).toBe('0');
  });

  it('flat series: zeros sit on the X-axis; non-zero is framed from 0', () => {
    expect(categoryTrendGeometry(points(0, 0), 300, 132, 12).dots.map((d) => d.y))
      .toEqual([120, 120]);
    const flat = categoryTrendGeometry(points(40, 40), 300, 132, 12);
    expect(flat.dots.map((d) => d.y)).toEqual([12, 12]);
    expect(flat.yTicks[0]?.label).toBe('0');
  });

  it('crossing zero adds a baseline; one-sided ranges do not', () => {
    const mixed = categoryTrendGeometry(points(-50, 100), 300, 132, 12);
    expect(mixed.zeroY).toBe(66);
    expect(mixed.yTicks.map((t) => t.label)).toContain('0');
    expect(categoryTrendGeometry(points(-50, -10), 300, 132, 12).zeroY).toBeNull();
    expect(categoryTrendGeometry(points(10, 50), 300, 132, 12).zeroY).toBeNull();
  });

  it('labels a lakh as 100k on the Y-axis', () => {
    const geometry = categoryTrendGeometry(
      points(200_000, 1_00_000 * 100),
      300,
      132,
      12,
    );
    expect(geometry.yTicks.map((t) => t.label)).toEqual(['0', '50k', '100k']);
  });
});
