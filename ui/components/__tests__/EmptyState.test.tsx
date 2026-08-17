import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { Button } from '@/ui/components/Button';
import { EmptyState } from '@/ui/components/EmptyState';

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

describe('EmptyState', () => {
  it('renders the shared CTA with the given action label', () => {
    const onAction = jest.fn();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <EmptyState
          title="Nothing pending"
          body="Go back to return."
          actionLabel="Go back"
          onAction={onAction}
        />,
      );
    });

    const cta = tree!.root.findByType(Button);
    expect(cta.props.label).toBe('Go back');
    expect(cta.props.onPress).toBe(onAction);
  });
});
