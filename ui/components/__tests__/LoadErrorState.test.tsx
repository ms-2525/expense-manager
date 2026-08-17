import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { Button } from '@/ui/components/Button';
import { LoadErrorState } from '@/ui/components/LoadErrorState';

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

describe('LoadErrorState', () => {
  it('is the shared error card with Try again', () => {
    const onRetry = jest.fn();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <LoadErrorState
          title="Could not load ledger"
          body="disk full"
          onRetry={onRetry}
        />,
      );
    });

    const cta = tree!.root.findByType(Button);
    expect(cta.props.label).toBe('Try again');
    expect(cta.props.onPress).toBe(onRetry);
  });
});
