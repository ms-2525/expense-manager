import React from 'react';
import { ActivityIndicator } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { colors } from '@/ui/theme/tokens';

describe('LoadingSpinner', () => {
  it('is large and brand blue', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<LoadingSpinner />);
    });

    const spinner = tree!.root.findByType(ActivityIndicator);
    expect(spinner.props.size).toBe('large');
    expect(spinner.props.color).toBe(colors.primaryInk);
  });
});
