/**
 * Closed-value override: the well can read the conversion (`5%*0.25`) while
 * the picker sheet rows stay plain percentages. a11y carries well + accent.
 */

import React from 'react';
import { Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';

jest.mock('@/ui/components/CenteredOverlay', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    CenteredOverlay: ({
      visible,
      children,
    }: {
      visible: boolean;
      children: React.ReactNode;
    }) => (visible ? <View testID="select-sheet">{children}</View> : null),
  };
});

jest.mock('@/ui/hooks/useReopenSheetAfterManageGear', () => ({
  useReopenSheetAfterManageGear: () => ({
    pressSheetGear: () => {},
  }),
}));

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

import { SelectField } from '../SelectField';

describe('SelectField closedValueLabel', () => {
  it('shows the override closed text + accent; sheet rows stay plain', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <SelectField
          label="Cashback %"
          value="5"
          onChange={() => {}}
          options={[{ value: '5', label: '5%' }]}
          closedValueLabel="5%*0.25"
          valueAccent={{ text: '+₹25.00', color: '#ffffff' }}
        />,
      );
    });

    const closed = tree!.root.find(
      (n) =>
        n.props.accessibilityRole === 'button' &&
        typeof n.props.accessibilityLabel === 'string' &&
        (n.props.accessibilityLabel as string).startsWith('Cashback %:'),
    );
    expect(closed.props.accessibilityLabel).toBe(
      'Cashback %: 5%*0.25 · +₹25.00',
    );

    const json = JSON.stringify(tree!.toJSON());
    expect(json).toContain('5%*0.25');
    expect(json).toContain('+₹25.00');

    act(() => {
      closed.props.onPress();
    });

    // The only row is the selected one — and it still labels `5%`.
    expect(
      tree!.root
        .findAllByType(Text)
        .some((t) => t.props.children === '5%'),
    ).toBe(true);
  });
});
