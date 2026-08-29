import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { HideArchivedAccountsHeaderButton } from '../HideArchivedAccountsHeaderButton';

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

jest.mock('@/ui/motion', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    MotionView: ({ children }: { children: React.ReactNode }) => (
      <View>{children}</View>
    ),
  };
});

describe('HideArchivedAccountsHeaderButton', () => {
  it('toggles hide on immediately when off', () => {
    const onValueChange = jest.fn();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <HideArchivedAccountsHeaderButton
          value={false}
          onValueChange={onValueChange}
        />,
      );
    });

    const btn = tree!.root.find(
      (node) =>
        node.props.accessibilityRole === 'button' &&
        node.props.accessibilityLabel === 'Hide archived accounts, off',
    );
    expect(tree!.root.findByProps({ name: 'eye-outline' })).toBeTruthy();

    act(() => {
      btn.props.onPress();
    });
    expect(onValueChange).toHaveBeenCalledWith(true);
  });

  it('toggles hide off immediately when on', () => {
    const onValueChange = jest.fn();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <HideArchivedAccountsHeaderButton
          value={true}
          onValueChange={onValueChange}
        />,
      );
    });

    const btn = tree!.root.find(
      (node) =>
        node.props.accessibilityRole === 'button' &&
        node.props.accessibilityLabel === 'Hide archived accounts, on',
    );
    expect(tree!.root.findByProps({ name: 'eye-off-outline' })).toBeTruthy();

    act(() => {
      btn.props.onPress();
    });
    expect(onValueChange).toHaveBeenCalledWith(false);
  });
});
