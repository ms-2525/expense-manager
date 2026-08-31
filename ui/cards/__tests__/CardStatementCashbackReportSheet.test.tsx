import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { CardStatementCashbackReportSheet } from '../CardStatementCashbackReportSheet';

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

jest.mock('@/ui/components/CenteredOverlay', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    CenteredOverlay: ({ children }: { children: React.ReactNode }) => (
      <View>{children}</View>
    ),
  };
});

describe('CardStatementCashbackReportSheet', () => {
  it('offers Cashback amount and Cashback rates with gallery icons', () => {
    const onDismiss = jest.fn();
    const onSelect = jest.fn();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <CardStatementCashbackReportSheet
          visible
          onDismiss={onDismiss}
          onSelect={onSelect}
        />,
      );
    });
    expect(tree!.root.findByProps({ children: '💸' })).toBeTruthy();
    expect(tree!.root.findByProps({ children: '％' })).toBeTruthy();
    const amount = tree!.root.find(
      (node) =>
        node.props.accessibilityRole === 'button' &&
        node.props.accessibilityLabel === 'Cashback amount',
    );
    act(() => {
      amount.props.onPress();
    });
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith('cashback');
  });
});
