import renderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';
import { Circle, Path, Text as SvgText } from 'react-native-svg';

import type { HubCategoryRow } from '@/domain/analysis';

jest.mock('react-native-gesture-handler', () => {
  const ReactLib = require('react');
  const { View: RNView } = require('react-native');
  const passthrough = ({ children, ...props }: { children?: unknown }) =>
    ReactLib.createElement(RNView, props, children);
  const pan = {
    maxPointers() {
      return this;
    },
    minDistance() {
      return this;
    },
    onStart() {
      return this;
    },
    onUpdate() {
      return this;
    },
  };
  return {
    GestureHandlerRootView: passthrough,
    GestureDetector: passthrough,
    Gesture: { Pan: () => pan },
  };
});

import { AnalysisCategoryDonut } from '../AnalysisCategoryDonut';
import {
  buildCategoryDonut,
  CATEGORY_DONUT_OTHERS_KEY,
  CATEGORY_DONUT_TOP,
  formatDonutPercent,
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

function renderDonut(slices = buildCategoryDonut([cat(0, -600), cat(1, -400)]).slices, totalMinor = -1000) {
  let tree: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <AnalysisCategoryDonut
        slices={slices}
        totalMinor={totalMinor}
        currencySymbol="₹"
        amountDisplayFormat="indian"
      />,
    );
  });
  return tree!;
}

function percentLabels(tree: renderer.ReactTestRenderer) {
  return tree.root
    .findAllByType(SvgText)
    .map((node) => ({
      text: node.props.children,
      fill: node.props.fill,
    }))
    .filter((row) => typeof row.text === 'string' && row.text.endsWith('%'));
}

describe('AnalysisCategoryDonut', () => {
  it('does not make ring slices tappable', () => {
    const tree = renderDonut();
    const pressed = tree.root.findAll(
      (node) => typeof node.props.onPress === 'function',
    );
    expect(pressed).toHaveLength(0);
    expect(
      tree.root.findAllByType(Circle).every((node) => node.props.onPress == null),
    ).toBe(true);
  });

  it('draws outside % labels in the matching slice colour', () => {
    const model = buildCategoryDonut([cat(0, -600), cat(1, -400)]);
    const tree = renderDonut(model.slices, model.totalMinor);
    const labels = percentLabels(tree);

    expect(labels).toEqual([
      { text: '60%', fill: model.slices[0].color },
      { text: '40%', fill: model.slices[1].color },
    ]);
    expect(tree.root.findAllByType(Path).length).toBeGreaterThanOrEqual(4);
  });

  it('hides % labels for slices under 5%', () => {
    const model = buildCategoryDonut([
      cat(0, -90),
      cat(1, -6),
      cat(2, -4),
    ]);
    const tree = renderDonut(model.slices, model.totalMinor);
    const labels = percentLabels(tree);

    expect(labels.map((row) => row.text)).toEqual(['90%', '6%']);
    expect(labels.some((row) => row.text === '4%')).toBe(false);
  });

  it('still labels a large Others slice', () => {
    const rows = Array.from({ length: 25 }, (_, i) => cat(i, -1));
    const model = buildCategoryDonut(rows);
    const others = model.slices.find((s) => s.key === CATEGORY_DONUT_OTHERS_KEY);
    expect(others).toBeTruthy();

    const tree = renderDonut(model.slices, model.totalMinor);
    const labels = percentLabels(tree);
    expect(labels).toEqual([
      {
        text: formatDonutPercent(others!.fraction),
        fill: others!.color,
      },
    ]);
    expect(model.slices).toHaveLength(CATEGORY_DONUT_TOP + 1);
  });

  it('keeps Total in the hole', () => {
    const tree = renderDonut();
    const copy = tree.root
      .findAllByType(Text)
      .map((node) => node.props.children);
    expect(copy).toContain('Total');
  });

  it('exposes rotate-by-dragging accessibility copy', () => {
    const tree = renderDonut();
    const rotatable = tree.root.findAll(
      (node) =>
        node.props.accessibilityRole === 'adjustable' &&
        node.props.accessibilityLabel ===
          'Category share chart. Drag around the ring to rotate.',
    );
    expect(rotatable.length).toBeGreaterThanOrEqual(1);
    expect(rotatable[0].props.accessibilityHint).toBe(
      'Open a category from the list below.',
    );
  });
});
