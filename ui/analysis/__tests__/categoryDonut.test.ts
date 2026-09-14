import type { HubCategoryRow } from '@/domain/analysis';

import {
  buildCategoryDonut,
  CATEGORY_DONUT_OTHERS_COLOR,
  CATEGORY_DONUT_OTHERS_KEY,
  CATEGORY_DONUT_SLICE_COLORS,
  CATEGORY_DONUT_TOP,
  donutSegments,
} from '../categoryDonut';

function cat(index: number, amountMinor: number): HubCategoryRow {
  return {
    categoryId: `c${index}`,
    categoryName: `Category ${index}`,
    categoryIcon: null,
    amountMinor,
    priorAmountMinor: null,
    subs: [],
  };
}

describe('buildCategoryDonut', () => {
  it('keeps the palette colours for the top rows and groups the tail into Others', () => {
    const rows = Array.from({ length: 10 }, (_, i) => cat(i, -(i + 1) * 100));
    const model = buildCategoryDonut(rows);

    expect(model.slices).toHaveLength(CATEGORY_DONUT_TOP + 1);
    expect(model.groupedCount).toBe(2);
    expect(model.totalMinor).toBe(-5500);

    const head = model.slices.slice(0, CATEGORY_DONUT_TOP);
    head.forEach((slice, index) => {
      expect(slice.category?.categoryId).toBe(`c${index}`);
      expect(slice.color).toBe(CATEGORY_DONUT_SLICE_COLORS[index]);
      expect(model.colorByCategoryId.get(`c${index}`)).toBe(
        CATEGORY_DONUT_SLICE_COLORS[index],
      );
    });

    const others = model.slices[CATEGORY_DONUT_TOP];
    expect(others.key).toBe(CATEGORY_DONUT_OTHERS_KEY);
    expect(others.label).toBe('Others');
    expect(others.amountMinor).toBe(1900);
    expect(others.category).toBeNull();
    expect(others.color).toBe(CATEGORY_DONUT_OTHERS_COLOR);
    expect(model.colorByCategoryId.get('c8')).toBe(CATEGORY_DONUT_OTHERS_COLOR);
    expect(model.colorByCategoryId.get('c9')).toBe(CATEGORY_DONUT_OTHERS_COLOR);

    const fractionSum = model.slices.reduce((s, x) => s + x.fraction, 0);
    expect(fractionSum).toBeCloseTo(1, 10);
  });

  it('does not add an Others slice at exactly the palette size', () => {
    const rows = Array.from({ length: CATEGORY_DONUT_TOP }, (_, i) =>
      cat(i, -(i + 1) * 100),
    );
    const model = buildCategoryDonut(rows);

    expect(model.slices).toHaveLength(CATEGORY_DONUT_TOP);
    expect(model.groupedCount).toBe(0);
    expect(model.slices.some((s) => s.key === CATEGORY_DONUT_OTHERS_KEY)).toBe(
      false,
    );
    expect(model.colorByCategoryId.size).toBe(CATEGORY_DONUT_TOP);
  });

  it('keeps the signed total while sizing slices by magnitude (refund mix)', () => {
    const model = buildCategoryDonut([cat(0, -50000), cat(1, 20000)]);

    expect(model.totalMinor).toBe(-30000);
    expect(model.slices[0].amountMinor).toBe(50000);
    expect(model.slices[0].fraction).toBeCloseTo(5 / 7, 10);
    expect(model.slices[1].amountMinor).toBe(20000);
    expect(model.slices[1].fraction).toBeCloseTo(2 / 7, 10);
  });

  it('returns no slices when every amount is zero', () => {
    const model = buildCategoryDonut([cat(0, 0), cat(1, 0)]);

    expect(model.slices).toEqual([]);
    expect(model.groupedCount).toBe(0);
    expect(model.colorByCategoryId.size).toBe(0);
  });
});

describe('donutSegments', () => {
  it('lays slices end to end with dash offsets and closes the ring exactly', () => {
    const slices = buildCategoryDonut([
      cat(0, -100),
      cat(1, -100),
      cat(2, -100),
    ]).slices;
    const segments = donutSegments(slices, 300);

    expect(segments).toHaveLength(3);
    expect(segments[0].dashArray[0]).toBeCloseTo(100, 10);
    expect(segments[0].dashOffset).toBe(0);
    expect(segments[1].dashOffset).toBeCloseTo(-100, 10);
    expect(segments[2].dashOffset).toBeCloseTo(-200, 10);

    const covered = segments.reduce((sum, s) => sum + s.dashArray[0], 0);
    expect(covered).toBeCloseTo(300, 10);
  });

  it('gives a single slice the whole circumference with no gap', () => {
    const slices = buildCategoryDonut([cat(0, -100)]).slices;
    const segments = donutSegments(slices, 250);

    expect(segments[0].dashArray).toEqual([250, 0]);
  });

  it('absorbs fraction rounding drift into the last slice', () => {
    const slices = buildCategoryDonut([
      cat(0, -1),
      cat(1, -1),
      cat(2, -1),
    ]).slices;
    const segments = donutSegments(slices, 100);

    expect(segments[2].dashArray[0]).toBeCloseTo(
      100 - 100 / 3 - 100 / 3,
      10,
    );
    expect(segments.reduce((sum, s) => sum + s.dashArray[0], 0)).toBeCloseTo(
      100,
      10,
    );
  });
});
