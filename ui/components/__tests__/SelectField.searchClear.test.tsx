/**
 * Picker Search… X clears the typed query only — not the selected value.
 */

import React from 'react';
import { Text, TextInput } from 'react-native';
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

describe('SelectField Search… clear', () => {
  it('clears the typed query and keeps the pick', () => {
    const onChange = jest.fn();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <SelectField
          label="Category"
          value="food"
          onChange={onChange}
          searchThreshold={1}
          options={[
            { value: 'food', label: 'Food' },
            { value: 'rent', label: 'Rent' },
          ]}
        />,
      );
    });

    const open = tree!.root.find(
      (n) =>
        n.props.accessibilityRole === 'button' &&
        typeof n.props.accessibilityLabel === 'string' &&
        (n.props.accessibilityLabel as string).startsWith('Category:'),
    );
    act(() => {
      open.props.onPress();
    });

    const search = tree!.root.findByType(TextInput);
    act(() => {
      search.props.onChangeText('rent');
    });
    const clear = tree!.root.find(
      (n) =>
        n.props.accessibilityRole === 'button' &&
        n.props.accessibilityLabel === 'Clear search',
    );
    act(() => {
      clear.props.onPress();
    });

    expect(tree!.root.findByType(TextInput).props.value).toBeUndefined();
    expect(
      tree!.root.findAll((n) => n.props.accessibilityLabel === 'Clear search'),
    ).toHaveLength(0);
    expect(onChange).not.toHaveBeenCalled();
    expect(
      tree!.root.findAllByType(Text).some((t) => t.props.children === 'Food'),
    ).toBe(true);
  });
});
