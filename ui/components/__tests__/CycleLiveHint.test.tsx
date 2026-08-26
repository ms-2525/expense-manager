import React from 'react';
import { Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { CycleLiveHint } from '@/ui/components/CycleLiveHint';
import { fieldStyles } from '@/ui/components/fieldStyles';

describe('CycleLiveHint', () => {
  it('renders nothing when the helper is empty', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<CycleLiveHint>{null}</CycleLiveHint>);
    });
    expect(tree!.root.findAllByType(Text)).toHaveLength(0);
  });

  it('uses the shared cycle helper chrome', () => {
    const copy =
      'Statement period: 16 of previous month to 15 of current month (e.g. 16-02-2026 to 15-03-2026)';
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<CycleLiveHint>{copy}</CycleLiveHint>);
    });
    const text = tree!.root.findByType(Text);
    expect(text.props.children).toBe(copy);
    expect(text.props.style).toBe(fieldStyles.cycleLiveHint);
    expect(text.props.accessibilityLiveRegion).toBe('polite');
  });
});
