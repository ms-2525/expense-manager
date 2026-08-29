import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { TitleAboveSubtext } from '@/ui/components/Subtext';
import { colors } from '@/ui/theme/tokens';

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
  rawNetMinor: 0,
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

  it('announces breakup on the parent and leftover, transactions on a named sub', () => {
    const leftover: BudgetPaintCard = {
      ...parent,
      id: 'lo',
      parentBudgetId: 'p1',
      isLeftover: true,
      name: 'All other sub-categories (1)',
    };
    const fruit: BudgetPaintCard = {
      ...parent,
      id: 'fruit',
      parentBudgetId: 'p1',
      name: 'Fruit',
    };
    const tree = renderCard({
      group: { parent, children: [fruit, leftover] },
      onPressChild: () => {},
    });
    expect(
      tree.root.findAll(
        (node) =>
          node.props.accessibilityLabel === 'View Groceries breakup',
      ).length,
    ).toBeGreaterThan(0);
    expect(
      tree.root.findAll(
        (node) =>
          node.props.accessibilityLabel === 'View Groceries transactions',
      ),
    ).toHaveLength(0);
    expect(
      tree.root.find(
        (node) =>
          node.props.accessibilityLabel === 'View Fruit transactions',
      ),
    ).toBeTruthy();
    expect(
      tree.root.find(
        (node) =>
          node.props.accessibilityLabel ===
          'View All other sub-categories (1) breakup',
      ),
    ).toBeTruthy();
  });

  it('shows grain chips instead of a title on the category board', () => {
    const tree = renderCard({
      showLeadingEmoji: false,
      grainChips: {
        chips: [{ key: 'month', label: 'Month', tone: 'green' }],
        selectedKey: 'month',
        onSelect: jest.fn(),
      },
    });
    expect(tree.root.findByProps({ children: 'Month' })).toBeTruthy();
    expect(tree.root.findAllByType(TitleAboveSubtext)).toHaveLength(0);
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

  it('shows a display-only linked mark when showLinkedMark is true', () => {
    const tree = renderCard({ showLinkedMark: true });
    expect(tree.root.findByProps({ name: 'link-outline' })).toBeTruthy();
    expect(
      tree.root.findByProps({ accessibilityLabel: 'Linked budgets' }),
    ).toBeTruthy();
    expect(
      tree.root.findAll(
        (node) =>
          node.props.accessibilityRole === 'button' &&
          node.props.accessibilityLabel === 'Linked budgets',
      ),
    ).toHaveLength(0);
  });

  it('hides the linked mark by default', () => {
    const tree = renderCard();
    expect(tree.root.findAllByProps({ name: 'link-outline' })).toHaveLength(0);
  });
});

describe('BudgetCard counted fill copy', () => {
  it('shows muted net brackets under Spent when signed net is negative and not Spent', () => {
    const tree = renderCard({
      group: {
        parent: {
          ...parent,
          spentMinor: 0,
          rawNetMinor: -10_000,
          remainingMinor: 1_500_000,
        },
        children: [],
      },
    });
    expect(tree.root.findByProps({ children: '(-₹100.00)' })).toBeTruthy();
    expect(tree.root.findByProps({ children: 'Remaining ₹15,000.00' })).toBeTruthy();
  });

  it('shows muted net brackets under Spent when signed net is positive and not Spent', () => {
    const tree = renderCard({
      group: {
        parent: {
          ...parent,
          spentMinor: 3_041_816,
          rawNetMinor: 2_881_116,
          remainingMinor: 1_458_184,
          percent: 608,
          tone: 'exceeded',
        },
        children: [],
      },
    });
    expect(tree.root.findByProps({ children: '(₹28,811.16)' })).toBeTruthy();
  });

  it('omits brackets when signed net already equals Spent', () => {
    const tree = renderCard({
      group: {
        parent: {
          ...parent,
          spentMinor: 100_000,
          rawNetMinor: 100_000,
          remainingMinor: 1_400_000,
        },
        children: [],
      },
    });
    expect(
      tree.root.findAll((node) =>
        String(node.props.children ?? '').startsWith('(-₹'),
      ),
    ).toHaveLength(0);
  });

  it('paints tappable % with the fill-bar tone, not primary blue', () => {
    const tree = renderCard({
      onPressPercent: () => {},
      group: {
        parent: {
          ...parent,
          percent: 0,
          tone: 'under',
          pace: [
            {
              grain: 'day',
              label: 'Day',
              budgetMinor: 1,
              spentMinor: 0,
              safeMinor: 1,
              budgetDivisor: '(1 day)',
              spentDivisor: '(1 day)',
              safeDivisor: '(1 day)',
            },
          ],
        },
        children: [],
      },
    });
    const pct = tree.root.findByProps({ children: '0%' });
    const styles = [pct.props.style].flat(2).filter(Boolean) as {
      color?: string;
    }[];
    const color = styles.find((item) => item.color)?.color;
    expect(color).toBe(colors.moneyPositive);
    expect(color).not.toBe(colors.primaryInk);
    const hit = tree.root.find(
      (node) =>
        node.props.accessibilityLabel === '0% pace for Groceries',
    );
    const hitStyles = [hit.props.style].flat(2).filter(Boolean) as {
      borderColor?: string;
      backgroundColor?: string;
    }[];
    expect(hitStyles.some((item) => item.borderColor === colors.primaryInk)).toBe(
      false,
    );
  });
});
