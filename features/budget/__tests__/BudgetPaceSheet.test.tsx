import React from 'react';
import { ScrollView, Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { LeadingEmoji } from '@/ui/components/LeadingEmoji';

import { BudgetPaceSheet } from '../ui/BudgetPaceSheet';
import { BUDGET_PACE_SPENT_HINT } from '../ui/budgetFillCopy';
import type { BudgetPaintCard } from '../ui/budgetPaint';

jest.mock('@/ui/components/CenteredOverlay', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    CenteredOverlay: ({
      children,
      footer,
    }: {
      children: React.ReactNode;
      footer?: React.ReactNode;
    }) => (
      <View testID="overlay">
        <View testID="overlay-body">{children}</View>
        {footer ? <View testID="overlay-footer">{footer}</View> : null}
      </View>
    ),
  };
});

const card: BudgetPaintCard = {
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
  pace: [
    {
      grain: 'day',
      label: 'Day',
      budgetMinor: 50_000,
      spentMinor: 0,
      safeMinor: 50_000,
      budgetDivisor: '(31 days)',
      spentDivisor: '(1 day)',
      safeDivisor: '(31 days)',
    },
  ],
  icon: '🛒',
};

describe('BudgetPaceSheet Edit footer', () => {
  it('puts the category icon, grain pill, and fill amount on the title', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <BudgetPaceSheet
          visible
          card={card}
          titleIcon="🛒"
          currencySymbol="₹"
          amountFormat="indian"
          onDismiss={() => {}}
        />,
      );
    });
    const emojis = tree!.root.findAllByType(LeadingEmoji).map((n) => n.props.emoji);
    expect(emojis).toContain('🛒');
    const texts = tree!.root.findAllByType(Text).map((n) => n.props.children);
    expect(texts).toContain('Groceries pace');
    expect(texts).toContain('Month');
    expect(texts).toContain('₹15,000.00');
    expect(texts).toContain('Spent ₹0.00');
    expect(texts).toContain('Remaining ₹15,000.00');
    expect(texts).toContain('(31 days)');
    const scroll = tree!.root.findByType(ScrollView);
    expect(scroll.props.horizontal).toBe(true);
  });

  it('puts Edit budget in the overlay footer for a stored card', () => {
    const onEdit = jest.fn();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <BudgetPaceSheet
          visible
          card={card}
          currencySymbol="₹"
          amountFormat="indian"
          onDismiss={() => {}}
          onEdit={onEdit}
        />,
      );
    });
    const footer = tree!.root.findByProps({ testID: 'overlay-footer' });
    const edit = footer.find(
      (node) =>
        node.props.label === 'Edit budget' ||
        node.props.children === 'Edit budget',
    );
    expect(edit).toBeTruthy();
    act(() => {
      edit.props.onPress?.();
    });
    expect(onEdit).toHaveBeenCalled();
    expect(
      footer.findAllByType(Text).some((n) => n.props.children === BUDGET_PACE_SPENT_HINT),
    ).toBe(true);
  });

  it('keeps the Spent hint on leftover with no Edit', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <BudgetPaceSheet
          visible
          card={{ ...card, isLeftover: true, name: 'All other sub-categories' }}
          currencySymbol="₹"
          amountFormat="indian"
          onDismiss={() => {}}
        />,
      );
    });
    const footer = tree!.root.findByProps({ testID: 'overlay-footer' });
    expect(
      footer.findAll((node) => node.props.label === 'Edit budget'),
    ).toHaveLength(0);
    expect(
      footer.findAllByType(Text).some((n) => n.props.children === BUDGET_PACE_SPENT_HINT),
    ).toBe(true);
  });
});
