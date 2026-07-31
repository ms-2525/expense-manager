/**
 * Portal host: children of OverlayPortal must not stay under the call site.
 */

import React from 'react';
import { Text, View } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { OverlayHostProvider, OverlayPortal } from '@/ui/overlay/OverlayHost';

describe('OverlayHost', () => {
  it('renders portaled content under the host, not the call-site parent', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <OverlayHostProvider>
          <View testID="call-site">
            <OverlayPortal>
              <Text>portaled-body</Text>
            </OverlayPortal>
          </View>
        </OverlayHostProvider>,
      );
    });

    const callSite = tree!.root.findByProps({ testID: 'call-site' });
    // Portal returns null at call site — text is not a descendant of call-site.
    expect(callSite.findAllByType(Text)).toHaveLength(0);

    // Portaled body is somewhere in the full tree.
    const texts = tree!.root.findAllByType(Text);
    expect(texts.some((n) => n.props.children === 'portaled-body')).toBe(true);
  });

  it('falls back to in-place render without a provider (tests / isolation)', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <OverlayPortal>
          <Text>inline-fallback</Text>
        </OverlayPortal>,
      );
    });

    const texts = tree!.root.findAllByType(Text);
    expect(texts.some((n) => n.props.children === 'inline-fallback')).toBe(
      true,
    );
  });
});
