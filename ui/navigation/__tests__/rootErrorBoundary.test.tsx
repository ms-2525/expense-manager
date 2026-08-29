import * as fs from 'node:fs';
import * as path from 'node:path';

import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { Button } from '@/ui/components/Button';
import { colors } from '@/ui/theme/tokens';
import { RootErrorBoundary } from '@/ui/navigation/RootErrorBoundary';

jest.mock('react-native-gesture-handler', () => ({
  GestureHandlerRootView: 'GestureHandlerRootView',
  Pressable: 'GHPressable',
}));

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

jest.mock('react-native-safe-area-context', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    SafeAreaProvider: (props: object) => <View {...props} />,
    SafeAreaView: (props: object) => <View {...props} />,
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  };
});

jest.mock('@/ui/motion', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    MotionView: ({ children }: { children: React.ReactNode }) => (
      <View>{children}</View>
    ),
  };
});

const root = path.join(__dirname, '../../..');

describe('RootErrorBoundary', () => {
  it('uses theme tokens and Try again like LoadErrorState', () => {
    const retry = jest.fn();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <RootErrorBoundary
          error={new Error('boom')}
          retry={retry}
        />,
      );
    });

    const cta = tree!.root.findByType(Button);
    expect(cta.props.label).toBe('Try again');
    expect(cta.props.onPress).toBe(retry);

    const json = JSON.stringify(tree!.toJSON());
    expect(json).toContain(colors.background);
  });

  it('wraps Try again in GestureHandlerRootView (Expo Router replaces the app-root wrap)', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <RootErrorBoundary
          error={new Error('boom')}
          retry={() => {}}
        />,
      );
    });

    const ghRoot = tree!.root.findByType('GestureHandlerRootView' as never);
    expect(ghRoot).toBeTruthy();
    expect(ghRoot.findByType(Button).props.label).toBe('Try again');
  });

  it('is the only crash shell — root layout re-exports it; tabs and Settings do not', () => {
    const layout = fs.readFileSync(path.join(root, 'app/_layout.tsx'), 'utf8');
    expect(layout).toContain('RootErrorBoundary');
    expect(layout).not.toMatch(/export \{ ErrorBoundary \} from 'expo-router'/);

    const tabs = fs.readFileSync(
      path.join(root, 'app/(tabs)/_layout.tsx'),
      'utf8',
    );
    expect(tabs).not.toContain('ErrorBoundary');
    // (tabs) is a native-stack screen — Fabric can drop the app-root GH
    // context. Tab LoadErrorState / Button need a local root.
    expect(tabs).toContain('GestureHandlerRootView');

    const settings = fs.readFileSync(
      path.join(root, 'app/settings/_layout.tsx'),
      'utf8',
    );
    expect(settings).not.toContain('ErrorBoundary');
  });
});
