import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { AttachSourceSheet } from '../AttachSourceSheet';

jest.mock('@/ui/components/CenteredOverlay', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    CenteredOverlay: ({ children }: { children: React.ReactNode }) => (
      <View>{children}</View>
    ),
  };
});

describe('AttachSourceSheet', () => {
  it('keeps Camera / Gallery / Files on the shared option sheet', () => {
    const onSelect = jest.fn();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <AttachSourceSheet
          visible
          onDismiss={() => {}}
          onSelect={onSelect}
        />,
      );
    });
    expect(tree!.root.findByProps({ children: 'Attach' })).toBeTruthy();
    const gallery = tree!.root.find(
      (node) =>
        node.props.accessibilityRole === 'button' &&
        node.props.accessibilityLabel === 'Gallery',
    );
    act(() => {
      gallery.props.onPress();
    });
    expect(onSelect).toHaveBeenCalledWith('gallery');
  });
});
