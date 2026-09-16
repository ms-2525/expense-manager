import type { ReactElement } from 'react';
import renderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';
import { Circle, Line, Path, Svg } from 'react-native-svg';

import { AnalysisCategoryTrend } from '../AnalysisCategoryTrend';
import type { CategoryTrendPoint } from '../categoryTrend';

const twoPoints: CategoryTrendPoint[] = [
  { key: '2026-09-01', label: 'Sep', amountMinor: -2500 },
  { key: '2026-08-01', label: 'Aug', amountMinor: -1000 },
];

function render(element: ReactElement) {
  let tree: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(element);
  });
  return tree!;
}

function layoutChart(tree: renderer.ReactTestRenderer, width = 320) {
  const target = tree.root.findAll(
    (node) => typeof node.props.onLayout === 'function',
  )[0];
  act(() => {
    target.props.onLayout({
      nativeEvent: { layout: { x: 0, y: 0, width, height: 132 } },
    });
  });
}

function textContent(tree: renderer.ReactTestRenderer): unknown[] {
  return tree.root
    .findAllByType(Text)
    .map((node) => node.props.children);
}

function countDots(tree: renderer.ReactTestRenderer): number {
  return tree.root.findAllByType(Circle).length;
}

function countLinePaths(tree: renderer.ReactTestRenderer): number {
  return tree.root.findAllByType(Path).length;
}

function chartWidth(tree: renderer.ReactTestRenderer): number | undefined {
  return tree.root.findAllByType(Svg)[0]?.props.width;
}

describe('AnalysisCategoryTrend', () => {
  it('renders the card copy, period labels, line and dots', () => {
    const tree = render(
      <AnalysisCategoryTrend
        points={twoPoints}
        subtitle="All categories · expense · newest to oldest"
        color="#123456"
      />,
    );
    layoutChart(tree);

    expect(textContent(tree)).toEqual(
      expect.arrayContaining([
        'Category trend',
        'All categories · expense · newest to oldest',
        'Sep',
        'Aug',
      ]),
    );
    expect(countDots(tree)).toBe(2);
    expect(countLinePaths(tree)).toBe(1);
    expect(tree.root.findAllByType(Line).length).toBeGreaterThanOrEqual(1);
    expect(chartWidth(tree)).toBe(276);
    expect(textContent(tree)).toEqual(
      expect.arrayContaining(['-25', '-20', '-15', '-10']),
    );
  });

  it('labels Y-axis amounts in thousands k (2k, 100k)', () => {
    const tree = render(
      <AnalysisCategoryTrend
        points={[
          { key: '2026-09-01', label: 'Sep', amountMinor: -1_00_000 * 100 },
          { key: '2026-08-01', label: 'Aug', amountMinor: -200_000 },
        ]}
        subtitle="All categories · expense · newest to oldest"
        color="#123456"
      />,
    );
    layoutChart(tree);

    expect(textContent(tree)).toEqual(
      expect.arrayContaining(['0', '-50k', '-100k', 'Sep', 'Aug']),
    );
  });

  it('grows wider than the card so long windows scroll on', () => {
    const tree = render(
      <AnalysisCategoryTrend
        points={[
          ...twoPoints,
          { key: '2026-07-01', label: 'Jul', amountMinor: -500 },
        ]}
        subtitle="All categories · expense · newest to oldest"
        color="#123456"
      />,
    );
    layoutChart(tree, 150);

    expect(chartWidth(tree)).toBe(312);
    expect(countDots(tree)).toBe(3);
  });

  it('draws a single dot (no line) for a one-period window', () => {
    const tree = render(
      <AnalysisCategoryTrend
        points={[twoPoints[0]!]}
        subtitle="Groceries · expense · newest to oldest"
        color="#123456"
      />,
    );
    layoutChart(tree);

    expect(textContent(tree)).toContain('Sep');
    expect(countDots(tree)).toBe(1);
    expect(countLinePaths(tree)).toBe(0);
  });
});
