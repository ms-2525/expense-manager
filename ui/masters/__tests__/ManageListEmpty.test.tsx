import React from 'react';
import { Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { ManageListEmpty, MANAGE_LIST_NO_MATCHES } from '../ManageListEmpty';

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

function textLabels(tree: renderer.ReactTestRenderer): string[] {
  return tree.root
    .findAllByType(Text)
    .flatMap((node) => {
      const c = node.props.children;
      return typeof c === 'string' ? [c] : [];
    });
}

describe('ManageListEmpty', () => {
  it('shows No matches when a search is open', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <ManageListEmpty
          searching
          title="No payees yet"
          body="Add a person or business you pay or receive from."
          actionLabel="Add payee"
          onAction={() => undefined}
        />,
      );
    });
    const labels = textLabels(tree!);
    expect(labels).toContain(MANAGE_LIST_NO_MATCHES);
    expect(labels).not.toContain('Add payee');
  });

  it('shows the empty card and Add when the list is empty', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <ManageListEmpty
          searching={false}
          icon="person-outline"
          title="No payees yet"
          body="Add a person or business you pay or receive from."
          actionLabel="Add payee"
          onAction={() => undefined}
        />,
      );
    });
    const labels = textLabels(tree!);
    expect(labels).toContain('No payees yet');
    expect(labels).toContain('Add payee');
    expect(labels).not.toContain(MANAGE_LIST_NO_MATCHES);
  });
});
