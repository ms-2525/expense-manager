import React from 'react';
import { Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { HeaderIconButton } from '@/ui/components/AppHeader';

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

describe('HeaderIconButton', () => {
  it('shows an optional badge on the shared ring', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <HeaderIconButton
          icon="options-outline"
          accessibilityLabel="Filters, 3 active"
          onPress={() => undefined}
          badge="3"
        />,
      );
    });

    const labels = tree!.root
      .findAllByType(Text)
      .map((node) => node.props.children);
    expect(labels).toContain('3');
  });

  it('hides the badge when none is passed', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <HeaderIconButton
          icon="add-outline"
          accessibilityLabel="Add transaction"
          onPress={() => undefined}
        />,
      );
    });

    expect(tree!.root.findAllByType(Text)).toHaveLength(0);
  });

  it('renders iconElement instead of an Ionicons glyph', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <HeaderIconButton
          iconElement={<Text>note</Text>}
          accessibilityLabel="Account notes"
          onPress={() => undefined}
        />,
      );
    });

    const labels = tree!.root
      .findAllByType(Text)
      .map((node) => node.props.children);
    expect(labels).toContain('note');
  });
});
