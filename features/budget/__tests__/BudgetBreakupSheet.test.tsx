import React from 'react';
import { Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { DashedFieldButton } from '@/ui/components/DashedFieldButton';
import { LeadingEmoji } from '@/ui/components/LeadingEmoji';
import { selectSheetStyles } from '@/ui/components/selectSheetStyles';

import { BudgetBreakupSheet } from '../ui/BudgetBreakupSheet';

jest.mock('@/ui/components/CenteredOverlay', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    CenteredOverlay: ({
      children,
      bodyStyle,
      footer,
    }: {
      children: React.ReactNode;
      bodyStyle?: object;
      footer?: React.ReactNode;
    }) => (
      <View testID="overlay" style={bodyStyle}>
        <View testID="overlay-body">{children}</View>
        {footer ? <View testID="overlay-footer">{footer}</View> : null}
      </View>
    ),
  };
});

const fruitRow = {
  name: 'Fruit',
  icon: '🍎',
  netMinor: 400_000,
  storedCardId: 'b-fruit',
  subcategoryId: 'sub-fruit',
};

describe('BudgetBreakupSheet chrome', () => {
  it('uses select-sheet pad/title, category icon, and the dashed Show all field', () => {
    const onShowAll = jest.fn();
    const onPressRow = jest.fn();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <BudgetBreakupSheet
          visible
          title="Groceries"
          titleIcon="🛒"
          rows={[fruitRow]}
          currencySymbol="₹"
          amountFormat="indian"
          onDismiss={() => {}}
          onShowAll={onShowAll}
          onPressRow={onPressRow}
        />,
      );
    });
    const overlay = tree!.root.findByProps({ testID: 'overlay' });
    expect(overlay.props.style).toBe(selectSheetStyles.sheet);
    expect(
      tree!.root.findAllByType(Text).some((n) => n.props.children === 'Fruit'),
    ).toBe(true);
    const emojis = tree!.root.findAllByType(LeadingEmoji).map((n) => n.props.emoji);
    expect(emojis).toContain('🛒');
    expect(emojis).toContain('🍎');
    const dashed = tree!.root.findByType(DashedFieldButton);
    expect(dashed.props.label).toBe('Show all transactions');
    act(() => {
      dashed.props.onPress();
    });
    expect(onShowAll).toHaveBeenCalledTimes(1);
  });

  it('puts the grain pill and fill amount on the category title', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <BudgetBreakupSheet
          visible
          title="Groceries"
          titleIcon="🛒"
          grainLabel="Month"
          envelope={{
            fillAmountMinor: 1_500_000,
            spentMinor: 0,
            remainingMinor: 1_500_000,
            tone: 'under',
            flow: 'expense',
            active: true,
          }}
          rows={[fruitRow]}
          currencySymbol="₹"
          amountFormat="indian"
          onDismiss={() => {}}
          onShowAll={() => {}}
          onPressRow={() => {}}
        />,
      );
    });
    const texts = tree!.root.findAllByType(Text).map((n) => n.props.children);
    expect(texts).toContain('Month');
    expect(texts).toContain('₹15,000.00');
    expect(texts).toContain('Spent ₹0.00');
    expect(texts).toContain('Remaining ₹15,000.00');
  });

  it('opens the sub list when a row is pressed', () => {
    const onPressRow = jest.fn();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <BudgetBreakupSheet
          visible
          title="Groceries"
          rows={[fruitRow]}
          currencySymbol="₹"
          amountFormat="indian"
          onDismiss={() => {}}
          onShowAll={() => {}}
          onPressRow={onPressRow}
        />,
      );
    });
    const row = tree!.root.find(
      (node) => node.props.accessibilityLabel === 'Fruit ₹4,000.00',
    );
    act(() => {
      row.props.onPress();
    });
    expect(onPressRow).toHaveBeenCalledWith(fruitRow);
  });

  it('puts Edit budget in the overlay footer for a stored card', () => {
    const onEdit = jest.fn();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <BudgetBreakupSheet
          visible
          title="Groceries"
          rows={[fruitRow]}
          currencySymbol="₹"
          amountFormat="indian"
          onDismiss={() => {}}
          onShowAll={() => {}}
          onPressRow={() => {}}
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
  });

  it('omits the footer on leftover', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <BudgetBreakupSheet
          visible
          title="All other sub-categories"
          rows={[fruitRow]}
          currencySymbol="₹"
          amountFormat="indian"
          onDismiss={() => {}}
          onShowAll={() => {}}
          onPressRow={() => {}}
        />,
      );
    });
    expect(tree!.root.findAllByProps({ testID: 'overlay-footer' })).toHaveLength(
      0,
    );
  });
});
