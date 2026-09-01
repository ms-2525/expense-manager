/**
 * Search… well: onClose dismisses the box; omit it to clear typed text only.
 */

import React from 'react';
import { Keyboard, StyleSheet, TextInput } from 'react-native';
import renderer, { act } from 'react-test-renderer';

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

import { iconSize } from '@/ui/theme/tokens';

import { SearchQueryField } from '../SearchQueryField';

describe('SearchQueryField', () => {
  it('with onClose, always shows Close search and does not write empty', () => {
    const onChangeText = jest.fn();
    const onClose = jest.fn();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <SearchQueryField
          value=""
          onChangeText={onChangeText}
          onClose={onClose}
        />,
      );
    });
    const close = tree!.root.find(
      (n) =>
        n.props.accessibilityRole === 'button' &&
        n.props.accessibilityLabel === 'Close search',
    );
    act(() => {
      close.props.onPress();
    });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onChangeText).not.toHaveBeenCalled();
  });

  it('without onClose, Clear search appears after typing and writes empty', () => {
    const onChangeText = jest.fn();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <SearchQueryField
          value=""
          onChangeText={onChangeText}
          autoFocus={false}
        />,
      );
    });
    expect(
      tree!.root.findAll((n) => n.props.accessibilityLabel === 'Clear search'),
    ).toHaveLength(0);
    expect(tree!.root.findByType(TextInput).props.autoFocus).toBe(false);
    expect(tree!.root.findByType(TextInput).props.value).toBeUndefined();
    const slotStyle = StyleSheet.flatten(
      tree!.root.findByProps({ testID: 'search-clear-slot' }).props.style,
    );
    expect(slotStyle.width).toBe(iconSize.close);

    act(() => {
      tree!.update(
        <SearchQueryField
          value="hdfc"
          onChangeText={onChangeText}
          autoFocus={false}
        />,
      );
    });
    const clear = tree!.root.find(
      (n) =>
        n.props.accessibilityRole === 'button' &&
        n.props.accessibilityLabel === 'Clear search',
    );
    const blur = jest.spyOn(TextInput.prototype, 'blur').mockImplementation();
    const dismiss = jest.spyOn(Keyboard, 'dismiss').mockImplementation();
    try {
      act(() => {
        clear.props.onPressIn();
        clear.props.onPress();
      });
      expect(onChangeText).toHaveBeenCalledWith('');
      expect(blur).toHaveBeenCalled();
      expect(dismiss).toHaveBeenCalled();
    } finally {
      blur.mockRestore();
      dismiss.mockRestore();
    }
  });
});
