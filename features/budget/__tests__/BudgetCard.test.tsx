import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { BudgetCard } from '../ui/BudgetCard';
import type { BudgetPaintCard } from '../ui/budgetPaint';

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

const parent: BudgetPaintCard = {
  id: 'p1',
  categoryId: 'c1',
  flow: 'expense',
  name: 'Groceries',
  parentBudgetId: null,
  grain: 'month',
  active: true,
  isLeftover: false,
  spentMinor: 0,
  fillAmountMinor: 1_500_000,
  totalAmountMinor: 1_500_000,
  remainingMinor: 1_500_000,
  percent: 0,
  tone: 'under',
  startIso: '2026-08-01',
  endIso: null,
  clipStartIso: '2026-08-01',
  clipEndIso: '2026-08-31',
  pace: [],
  icon: null,
};

function renderCard(
  extra: Partial<React.ComponentProps<typeof BudgetCard>> = {},
) {
  let tree: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <BudgetCard
        group={{ parent, children: [] }}
        currencySymbol="₹"
        amountFormat="indian"
        dateFormat="DD-MM-YYYY"
        onPressParent={() => {}}
        {...extra}
      />,
    );
  });
  return tree!;
}

describe('BudgetCard parent menu', () => {
  it('puts a vertical ⋮ at the top-right and keeps % on the title', () => {
    const onPressMenu = jest.fn();
    const tree = renderCard({ onPressMenu });
    const more = tree.root.find(
      (node) =>
        node.props.accessibilityRole === 'button' &&
        node.props.accessibilityLabel === 'More actions for Groceries',
    );
    const icon = tree.root.findByProps({ name: 'ellipsis-vertical' });
    expect(icon).toBeTruthy();
    expect(tree.root.findByProps({ children: '0%' })).toBeTruthy();
    expect(
      tree.root.findAll((node) =>
        String(node.props.accessibilityLabel ?? '').startsWith('Linked '),
      ),
    ).toHaveLength(0);
    expect(
      tree.root.findAll(
        (node) =>
          node.props.accessibilityLabel ===
          'Add sub-category budget to Groceries',
      ),
    ).toHaveLength(0);
    act(() => {
      more.props.onPress();
    });
    expect(onPressMenu).toHaveBeenCalledWith(parent);
  });

  it('can paint the grain label without a ⋮ on the category board', () => {
    const tree = renderCard({
      titleName: 'Month',
      showLeadingEmoji: false,
    });
    expect(tree.root.findByProps({ children: 'Month' })).toBeTruthy();
    expect(
      tree.root.findAllByProps({ name: 'ellipsis-vertical' }),
    ).toHaveLength(0);
  });

  it('hides the ⋮ when there is no menu handler', () => {
    const tree = renderCard();
    expect(
      tree.root.findAll(
        (node) =>
          node.props.accessibilityLabel === 'More actions for Groceries',
      ),
    ).toHaveLength(0);
  });
});
