import type { HubCategoryRow } from '@/domain/analysis';

import {
  buildCategoryDonut,
  CATEGORY_DONUT_CHART,
  CATEGORY_DONUT_LABEL_MIN_FRACTION,
  CATEGORY_DONUT_OTHERS_COLOR,
  CATEGORY_DONUT_OTHERS_KEY,
  CATEGORY_DONUT_SLICE_COLORS,
  CATEGORY_DONUT_TOP,
  categoryDonutChartMetrics,
  donutCallouts,
  donutCalloutShown,
  donutFingerAngle,
  donutPolar,
  donutRotationAfterDrag,
  donutSegments,
  donutSliceArcs,
  formatDonutPercent,
  shortestAngleDelta,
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

describe('formatDonutPercent', () => {
  it.each([
    [0, '0%'],
    [0.004, '0%'],
    [0.049, '5%'],
    [0.05, '5%'],
    [0.054, '5%'],
    [0.125, '13%'],
    [0.234, '23%'],
    [0.995, '100%'],
    [1, '100%'],
    [-0.2, '0%'],
    [Number.NaN, '0%'],
    [Number.POSITIVE_INFINITY, '0%'],
  ])('maps %s to %s', (fraction, text) => {
    expect(formatDonutPercent(fraction)).toBe(text);
  });
});

describe('donutCalloutShown', () => {
  it('shows at the 5% floor and hides just under it', () => {
    expect(CATEGORY_DONUT_LABEL_MIN_FRACTION).toBe(0.05);
    expect(donutCalloutShown(0.05)).toBe(true);
    expect(donutCalloutShown(0.049)).toBe(false);
    expect(donutCalloutShown(0)).toBe(false);
    expect(donutCalloutShown(Number.NaN)).toBe(false);
    expect(donutCalloutShown(1)).toBe(true);
  });
});

describe('donutPolar', () => {
  it('puts 12 o’clock at the top and walks clockwise', () => {
    const p0 = donutPolar(10, 20, 5, 0);
    expect(p0.x).toBeCloseTo(10, 10);
    expect(p0.y).toBeCloseTo(15, 10);

    const pRight = donutPolar(10, 20, 5, Math.PI / 2);
    expect(pRight.x).toBeCloseTo(15, 10);
    expect(pRight.y).toBeCloseTo(20, 10);

    const pBottom = donutPolar(10, 20, 5, Math.PI);
    expect(pBottom.x).toBeCloseTo(10, 10);
    expect(pBottom.y).toBeCloseTo(25, 10);

    const pLeft = donutPolar(10, 20, 5, (3 * Math.PI) / 2);
    expect(pLeft.x).toBeCloseTo(5, 10);
    expect(pLeft.y).toBeCloseTo(20, 10);
  });
});

describe('shortestAngleDelta / donutRotationAfterDrag', () => {
  it('keeps a small clockwise drag as a small positive delta', () => {
    expect(shortestAngleDelta(0, 0.2)).toBeCloseTo(0.2, 10);
    expect(
      donutRotationAfterDrag(0, 0.2, 1),
    ).toBeCloseTo(1.2, 10);
  });

  it('unwraps the atan2 jump from +π to -π', () => {
    const from = Math.PI - 0.05;
    const to = -Math.PI + 0.05;
    expect(shortestAngleDelta(from, to)).toBeCloseTo(0.1, 10);
    expect(shortestAngleDelta(to, from)).toBeCloseTo(-0.1, 10);
  });
});

describe('donutFingerAngle', () => {
  it('returns null inside the hole and atan2 outside it', () => {
    expect(donutFingerAngle(10, 10, 10, 10, 24)).toBeNull();
    expect(donutFingerAngle(20, 10, 10, 10, 24)).toBeNull();
    expect(donutFingerAngle(40, 10, 10, 10, 24)).toBeCloseTo(0, 10);
    expect(donutFingerAngle(10, 40, 10, 10, 24)).toBeCloseTo(Math.PI / 2, 10);
  });
});

describe('donutSliceArcs / donutCallouts', () => {
  const metrics = categoryDonutChartMetrics();

  it('places two equal slices at 3 o’clock and 9 o’clock', () => {
    const slices = buildCategoryDonut([cat(0, -100), cat(1, -100)]).slices;
    const arcs = donutSliceArcs(slices);

    expect(arcs).toHaveLength(2);
    expect(arcs[0].midAngle).toBeCloseTo(Math.PI / 2, 10);
    expect(arcs[1].midAngle).toBeCloseTo((3 * Math.PI) / 2, 10);
    expect(arcs[1].endAngle).toBeCloseTo(2 * Math.PI, 10);
  });

  it('labels only slices at or above 5% with % text in the slice colour', () => {
    const slices = buildCategoryDonut([
      cat(0, -90),
      cat(1, -6),
      cat(2, -4),
    ]).slices;
    expect(slices[0].fraction).toBeCloseTo(0.9, 10);
    expect(slices[1].fraction).toBeCloseTo(0.06, 10);
    expect(slices[2].fraction).toBeCloseTo(0.04, 10);

    const callouts = donutCallouts(slices, 0);
    expect(callouts.map((c) => c.key)).toEqual(['c0', 'c1']);
    expect(callouts[0].text).toBe('90%');
    expect(callouts[1].text).toBe('6%');
    expect(callouts[0].color).toBe(slices[0].color);
    expect(callouts[1].color).toBe(slices[1].color);
    expect(callouts.every((c) => c.text.endsWith('%'))).toBe(true);
    expect(callouts.some((c) => /[A-Za-z]/.test(c.text))).toBe(false);
  });

  it('anchors right-half labels after the elbow and left-half labels before it', () => {
    const slices = buildCategoryDonut([cat(0, -100), cat(1, -100)]).slices;
    const [right, left] = donutCallouts(slices, 0);

    expect(right.textAnchor).toBe('start');
    expect(right.textX).toBeGreaterThan(right.elbowX);
    expect(left.textAnchor).toBe('end');
    expect(left.textX).toBeLessThan(left.elbowX);
  });

  it('puts the leader start on the ring rim', () => {
    const slices = buildCategoryDonut([cat(0, -100)]).slices;
    const [callout] = donutCallouts(slices, 0);
    const dist = Math.hypot(
      callout.innerX - metrics.center,
      callout.innerY - metrics.center,
    );
    expect(dist).toBeCloseTo(metrics.rimRadius, 8);
    expect(callout.leaderPath.startsWith('M ')).toBe(true);
    expect(callout.arrowPath.endsWith(' Z')).toBe(true);
  });

  it('rotates the callout with the ring (90° clockwise sends the first mid to 6 o’clock)', () => {
    const slices = buildCategoryDonut([cat(0, -100), cat(1, -100)]).slices;
    const [callout] = donutCallouts(slices, Math.PI / 2);
    expect(callout.midAngle).toBeCloseTo(Math.PI, 10);
    expect(callout.innerX).toBeCloseTo(metrics.center, 8);
    expect(callout.innerY).toBeGreaterThan(metrics.center);
  });

  it('returns no callouts for an empty ring', () => {
    expect(donutCallouts([], 0)).toEqual([]);
  });

  it('hides tiny head slices and still labels a large Others slice', () => {
    const rows = Array.from({ length: 25 }, (_, i) => cat(i, -1));
    const model = buildCategoryDonut(rows);
    expect(model.slices[0].fraction).toBeCloseTo(0.04, 10);
    const callouts = donutCallouts(model.slices, 0);
    expect(callouts).toHaveLength(1);
    expect(callouts[0].key).toBe(CATEGORY_DONUT_OTHERS_KEY);
  });

  it('still labels Others when that grouped slice is large enough', () => {
    const rows = Array.from({ length: CATEGORY_DONUT_TOP + 1 }, (_, i) =>
      cat(i, i === CATEGORY_DONUT_TOP ? -500 : -50),
    );
    const model = buildCategoryDonut(rows);
    const others = model.slices[CATEGORY_DONUT_TOP];
    expect(others.key).toBe(CATEGORY_DONUT_OTHERS_KEY);
    expect(others.fraction).toBeGreaterThan(CATEGORY_DONUT_LABEL_MIN_FRACTION);

    const callouts = donutCallouts(model.slices, 0);
    const othersCallout = callouts.find((c) => c.key === CATEGORY_DONUT_OTHERS_KEY);
    expect(othersCallout?.color).toBe(CATEGORY_DONUT_OTHERS_COLOR);
    expect(othersCallout?.text).toBe(formatDonutPercent(others.fraction));
  });

  it('uses the shared chart metrics (ring plus label pad)', () => {
    expect(metrics.canvas).toBe(
      CATEGORY_DONUT_CHART.ringSize + CATEGORY_DONUT_CHART.labelPad * 2,
    );
    expect(metrics.center).toBe(metrics.canvas / 2);
  });
});
