import renderer, { act } from 'react-test-renderer';

import type { HubCategoryRow } from '@/domain/analysis';

import { AnalysisHubCategoryList } from '../AnalysisHubCategoryList';

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

function cat(overrides: Partial<HubCategoryRow> = {}): HubCategoryRow {
  return {
    categoryId: 'c1',
    categoryName: 'Groceries',
    categoryIcon: '🛒',
    amountMinor: -50000,
    priorAmountMinor: null,
    subs: [],
    ...overrides,
  };
}

describe('AnalysisHubCategoryList nameAlwaysExpands', () => {
  it('expands a leaf to No subcategories and opens txns from the amount', () => {
    const onCategoryPress = jest.fn();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <AnalysisHubCategoryList
          categories={[cat()]}
          flow="all"
          currencySymbol="₹"
          amountDisplayFormat="indian"
          emptyText="none"
          nameAlwaysExpands
          onCategoryPress={onCategoryPress}
        />,
      );
    });

    const expand = tree!.root.find(
      (node) =>
        node.props.accessibilityRole === 'button' &&
        node.props.accessibilityLabel === 'Expand Groceries',
    );
    act(() => {
      expand.props.onPress();
    });
    expect(
      tree!.root.findAll(
        (node) =>
          typeof node.props.children === 'string' &&
          node.props.children === 'No subcategories',
      ).length,
    ).toBeGreaterThan(0);

    const amount = tree!.root.find(
      (node) =>
        node.props.accessibilityRole === 'button' &&
        node.props.accessibilityLabel ===
          'View all transactions for Groceries',
    );
    act(() => {
      amount.props.onPress();
    });
    expect(onCategoryPress).toHaveBeenCalledTimes(1);
  });
});

describe('AnalysisHubCategoryList legend dots', () => {
  it('paints the donut legend colour passed for a category', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <AnalysisHubCategoryList
          categories={[cat()]}
          flow="all"
          currencySymbol="₹"
          amountDisplayFormat="indian"
          emptyText="none"
          dotColorByCategoryId={new Map([['c1', '#123456']])}
        />,
      );
    });

    const dots = tree!.root.findAll((node) => {
      if (typeof node.type !== 'string') return false;
      const style = Array.isArray(node.props.style)
        ? node.props.style
        : [node.props.style];
      return style.some(
        (entry: { backgroundColor?: string } | undefined) =>
          entry?.backgroundColor === '#123456',
      );
    });
    expect(dots).toHaveLength(1);
  });
});
