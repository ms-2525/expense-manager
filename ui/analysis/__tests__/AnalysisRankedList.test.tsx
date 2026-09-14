import renderer, { act } from 'react-test-renderer';

import { AnalysisRankedList, type RankedListItem } from '../AnalysisRankedList';

const ITEMS: RankedListItem[] = [
  { key: 'Amazon', name: 'Amazon', amountMinor: -5000 },
  { key: 'No payee', name: 'No payee', amountMinor: -200 },
];

function renderList(onPressItem?: (item: RankedListItem) => void) {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <AnalysisRankedList
        title="Payees"
        items={ITEMS}
        currencySymbol="₹"
        amountDisplayFormat="indian"
        flow="expense"
        onPressItem={onPressItem}
      />,
    );
  });
  return tree;
}

describe('AnalysisRankedList row press', () => {
  it('opens the tapped ranked row', () => {
    const onPressItem = jest.fn();
    const tree = renderList(onPressItem);
    const row = tree.root.find(
      (node) =>
        node.props.accessibilityRole === 'button' &&
        node.props.accessibilityLabel === 'View transactions for Amazon',
    );
    act(() => {
      row.props.onPress();
    });
    expect(onPressItem).toHaveBeenCalledTimes(1);
    expect(onPressItem).toHaveBeenCalledWith(ITEMS[0]);
  });

  it('rows stay display-only without onPressItem', () => {
    const tree = renderList();
    expect(
      tree.root.findAll((node) => node.props.accessibilityRole === 'button'),
    ).toHaveLength(0);
  });
});
