import React from 'react';
import { Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import {
  VIEW_ONLY_HINT,
  ViewOnlyHintStrip,
} from '@/ui/components/ViewOnlyHintStrip';

describe('ViewOnlyHintStrip', () => {
  it('shows the shared view-only copy', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<ViewOnlyHintStrip />);
    });

    const strip = tree!.root.findByProps({ accessibilityRole: 'text' });
    expect(strip.props.accessibilityLabel).toBe(VIEW_ONLY_HINT);
    expect(tree!.root.findByType(Text).props.children).toBe(VIEW_ONLY_HINT);
  });

  it('accepts a custom message without telling the user to tap Edit', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <ViewOnlyHintStrip message="This account is archived · view only" />,
      );
    });
    expect(tree!.root.findByType(Text).props.children).toBe(
      'This account is archived · view only',
    );
  });
});
