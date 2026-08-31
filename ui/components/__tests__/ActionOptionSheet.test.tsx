import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { colors } from '@/ui/theme/tokens';
import { selectSheetStyles } from '@/ui/components/selectSheetStyles';

import { ActionOptionSheet } from '../ActionOptionSheet';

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

describe('ActionOptionSheet', () => {
  it('uses SelectField sheet title + row chrome and selects a key', () => {
    const onDismiss = jest.fn();
    const onSelect = jest.fn();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <ActionOptionSheet
          visible
          title="Groceries"
          options={[
            { key: 'add-sub', label: 'Add sub-category' },
            { key: 'linked', label: 'Linked (2)' },
          ]}
          onDismiss={onDismiss}
          onSelect={onSelect}
        />,
      );
    });
    const title = tree!.root.findByProps({ children: 'Groceries' });
    expect(title.props.style).toBe(selectSheetStyles.sheetTitle);
    const add = tree!.root.find(
      (node) =>
        node.props.accessibilityRole === 'button' &&
        node.props.accessibilityLabel === 'Add sub-category',
    );
    expect(add.props.style).toBe(selectSheetStyles.sheetRow);
    act(() => {
      add.props.onPress();
    });
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith('add-sub');
  });

  it('paints an optional leading icon well (Budget + / Linked)', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <ActionOptionSheet
          visible
          title="Groceries"
          options={[
            {
              key: 'add-sub',
              label: 'Add sub-category',
              icon: {
                name: 'add',
                color: colors.primaryInk,
                backgroundColor: colors.primarySoft,
                borderColor: colors.primaryInk,
              },
            },
          ]}
          onDismiss={() => {}}
          onSelect={() => {}}
        />,
      );
    });
    const icon = tree!.root.findByProps({ name: 'add' });
    expect(icon.props.color).toBe(colors.primaryInk);
  });

  it('renders Analysis gallery emoji when galleryIcon is set', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <ActionOptionSheet
          visible
          title="Reports"
          options={[
            {
              key: 'cashback',
              label: 'Cashback amount',
              galleryIcon: {
                emoji: '💸',
                backgroundColor: colors.primarySoft,
              },
            },
          ]}
          onDismiss={() => {}}
          onSelect={() => {}}
        />,
      );
    });
    expect(tree!.root.findByProps({ children: '💸' })).toBeTruthy();
  });
});
