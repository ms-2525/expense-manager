/**
 * Filter-sheet Search… X clears the typed query only — not ticks, not Apply.
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import React from 'react';
import { Text, TextInput } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { emptyTransactionSearchFilters } from '@/domain/transactions';
import { AppPressable } from '@/ui/components/AppPressable';

jest.mock('@/ui/components/CenteredOverlay', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    CenteredOverlay: ({
      visible,
      children,
      footer,
    }: {
      visible: boolean;
      children: React.ReactNode;
      footer?: React.ReactNode;
    }) =>
      visible ? (
        <View testID="filter-sheet">
          {children}
          {footer}
        </View>
      ) : null,
  };
});

jest.mock('@/ui/components/DateField', () => ({
  DateField: () => null,
}));

jest.mock('@/ui/components/AmountCalculator', () => ({
  AmountCalculator: () => null,
}));

jest.mock('@/ui/components/ActionOptionSheet', () => ({
  ActionOptionSheet: () => null,
}));

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

import { TransactionFilterSheet } from '../TransactionFilterSheet';

const accounts = [
  { id: 'hdfc', label: 'HDFC' },
  { id: 'sbi', label: 'SBI' },
];

function chipByLabel(tree: renderer.ReactTestRenderer, label: string) {
  return tree.root.findAllByType(AppPressable).find((node) => {
    if (node.props.accessibilityRole !== 'button') return false;
    return node.findAllByType(Text).some((t) => t.props.children === label);
  });
}

function renderSheet(
  applied = {
    ...emptyTransactionSearchFilters(),
    accountIds: ['hdfc'],
    types: ['expense' as const],
  },
) {
  const onApply = jest.fn();
  const onDismiss = jest.fn();
  let tree: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <TransactionFilterSheet
        visible
        onDismiss={onDismiss}
        applied={applied}
        onApply={onApply}
        accounts={accounts}
        categories={[]}
        subcategories={[]}
        payees={[]}
        paymentModes={[]}
        tags={[]}
        dateDisplayFormat="DD-MM-YYYY"
        amountDisplayFormat="indian"
        currencySymbol="₹"
      />,
    );
  });
  return { tree: tree!, onApply, onDismiss };
}

describe('TransactionFilterSheet Search… clear', () => {
  it('uses SearchQueryField, not a local Search… well', () => {
    const src = fs.readFileSync(
      path.join(__dirname, '../TransactionFilterSheet.tsx'),
      'utf8',
    );
    expect(src).toContain('SearchQueryField');
    expect(src).not.toContain('placeholder="Search…"');
  });

  it('defaults Search fields to all and toggles one off and on', () => {
    const { tree, onApply } = renderSheet();
    expect(chipByLabel(tree, 'Payee')?.props.accessibilityState).toEqual({
      selected: true,
    });

    act(() => {
      chipByLabel(tree, 'Payee')!.props.onPress();
    });
    expect(chipByLabel(tree, 'Payee')?.props.accessibilityState).toEqual({
      selected: false,
    });

    act(() => {
      chipByLabel(tree, 'Apply')!.props.onPress();
    });
    expect(onApply).toHaveBeenCalledWith(
      expect.objectContaining({
        searchFields: expect.not.arrayContaining(['payee']),
      }),
    );
  });

  it('hides the X until something is typed', () => {
    const { tree } = renderSheet();
    expect(
      tree.root.findAll(
        (n) => n.props.accessibilityLabel === 'Clear search',
      ),
    ).toHaveLength(0);
  });

  it('clears the typed query and keeps ticks', () => {
    const { tree, onApply, onDismiss } = renderSheet();

    const search = tree.root.findByType(TextInput);
    act(() => {
      search.props.onChangeText('hdfc');
    });

    const clear = tree.root.find(
      (n) =>
        n.props.accessibilityRole === 'button' &&
        n.props.accessibilityLabel === 'Clear search',
    );

    act(() => {
      clear.props.onPress();
    });

    const after = tree.root.findByType(TextInput);
    expect(after.props.value).toBeUndefined();
    expect(chipByLabel(tree, 'HDFC')?.props.accessibilityState).toEqual({
      selected: true,
    });
    expect(chipByLabel(tree, '↓ Exp')?.props.accessibilityState).toEqual({
      selected: true,
    });
    expect(onApply).not.toHaveBeenCalled();
    expect(onDismiss).not.toHaveBeenCalled();
    expect(
      tree.root.findAll(
        (n) => n.props.accessibilityLabel === 'Clear search',
      ),
    ).toHaveLength(0);
  });
});
