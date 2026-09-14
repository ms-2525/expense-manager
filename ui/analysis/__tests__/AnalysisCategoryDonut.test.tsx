import renderer, { act } from 'react-test-renderer';

import type { HubCategoryRow } from '@/domain/analysis';

import { AnalysisCategoryDonut } from '../AnalysisCategoryDonut';
import { buildCategoryDonut, CATEGORY_DONUT_TOP } from '../categoryDonut';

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

function tappableSlices(tree: renderer.ReactTestRenderer) {
  return tree.root.findAll(
    (node) =>
      typeof node.props.onPress === 'function' &&
      typeof node.props.accessibilityLabel === 'string',
  );
}

describe('AnalysisCategoryDonut', () => {
  it('opens the tapped category slice through onSlicePress', () => {
    const model = buildCategoryDonut([cat(0, -600), cat(1, -400)]);
    const onSlicePress = jest.fn();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <AnalysisCategoryDonut
          slices={model.slices}
          totalMinor={model.totalMinor}
          currencySymbol="₹"
          amountDisplayFormat="indian"
          onSlicePress={onSlicePress}
        />,
      );
    });

    const slices = tappableSlices(tree!);
    expect(slices).toHaveLength(2);

    act(() => {
      slices[0].props.onPress();
    });
    expect(onSlicePress).toHaveBeenCalledTimes(1);
    expect(onSlicePress.mock.calls[0][0]).toMatchObject({ key: 'c0' });
  });

  it('leaves the grouped Others slice display-only', () => {
    const rows = Array.from({ length: CATEGORY_DONUT_TOP + 2 }, (_, i) =>
      cat(i, -(i + 1) * 100),
    );
    const model = buildCategoryDonut(rows);
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <AnalysisCategoryDonut
          slices={model.slices}
          totalMinor={model.totalMinor}
          currencySymbol="₹"
          amountDisplayFormat="indian"
          onSlicePress={jest.fn()}
        />,
      );
    });

    expect(tappableSlices(tree!)).toHaveLength(CATEGORY_DONUT_TOP);
    expect(model.slices[CATEGORY_DONUT_TOP].label).toBe('Others');
  });
});
