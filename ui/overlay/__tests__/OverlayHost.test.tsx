/**
 * Portal host: children of OverlayPortal must not stay under the call site.
 * Empty absoluteFill hosts must not mount — they steal form-footer taps on
 * some Android Fabric builds.
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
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

  it('does not mount a full-screen host when no portals are open', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <OverlayHostProvider>
          <View testID="app">
            <Text>app-body</Text>
          </View>
        </OverlayHostProvider>,
      );
    });

    const views = tree!.root.findAllByType(View);
    const coveringHost = views.find((v) => {
      const style = StyleSheet.flatten(v.props.style);
      if (!style || typeof style !== 'object') return false;
      // absoluteFillObject / absoluteFill → position absolute + all edges 0
      return (
        style.position === 'absolute' &&
        style.top === 0 &&
        style.left === 0 &&
        style.right === 0 &&
        style.bottom === 0
      );
    });
    expect(coveringHost).toBeUndefined();
  });

  it('does not wrap open portals in an absoluteFill host (Modal siblings only)', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <OverlayHostProvider>
          <View testID="app">
            <OverlayPortal>
              <Text>portaled-body</Text>
            </OverlayPortal>
          </View>
        </OverlayHostProvider>,
      );
    });

    const views = tree!.root.findAllByType(View);
    const coveringHost = views.find((v) => {
      const style = StyleSheet.flatten(v.props.style);
      if (!style || typeof style !== 'object') return false;
      return (
        style.position === 'absolute' &&
        style.top === 0 &&
        style.left === 0 &&
        style.right === 0 &&
        style.bottom === 0
      );
    });
    // Portaled Modals create their own native windows; an absoluteFill
    // wrapper in the main tree steals form-footer taps on Android Fabric.
    expect(coveringHost).toBeUndefined();
  });

  it('keeps the portaled tree mounted when OverlayPortal children refresh', () => {
    let mounts = 0;
    function Probe({ label }: { label: string }) {
      React.useEffect(() => {
        mounts += 1;
      }, []);
      return <Text>{label}</Text>;
    }

    function App({ label }: { label: string }) {
      return (
        <OverlayHostProvider>
          <OverlayPortal>
            <Probe label={label} />
          </OverlayPortal>
        </OverlayHostProvider>
      );
    }

    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<App label="first" />);
    });
    expect(mounts).toBe(1);
    expect(
      tree!.root.findAllByType(Text).some((n) => n.props.children === 'first'),
    ).toBe(true);

    act(() => {
      tree.update(<App label="second" />);
    });
    expect(mounts).toBe(1);
    expect(
      tree!.root.findAllByType(Text).some((n) => n.props.children === 'second'),
    ).toBe(true);
  });
});
