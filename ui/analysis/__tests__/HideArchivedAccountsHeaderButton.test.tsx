import React from 'react';
import renderer, { act } from 'react-test-renderer';

import {
  HideArchivedAccountsHeaderButton,
  useHideArchivedAccountsStackHeader,
} from '../HideArchivedAccountsHeaderButton';

const mockSetOptions = jest.fn();

jest.mock('expo-router', () => ({
  useNavigation: () => ({ setOptions: mockSetOptions }),
}));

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

describe('HideArchivedAccountsHeaderButton', () => {
  it('toggles hide on immediately when off', () => {
    const onValueChange = jest.fn();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <HideArchivedAccountsHeaderButton
          value={false}
          onValueChange={onValueChange}
        />,
      );
    });

    const btn = tree!.root.find(
      (node) =>
        node.props.accessibilityRole === 'button' &&
        node.props.accessibilityLabel === 'Hide archived accounts, off',
    );
    expect(tree!.root.findByProps({ name: 'eye-outline' })).toBeTruthy();

    act(() => {
      btn.props.onPress();
    });
    expect(onValueChange).toHaveBeenCalledWith(true);
  });

  it('toggles hide off immediately when on', () => {
    const onValueChange = jest.fn();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <HideArchivedAccountsHeaderButton
          value={true}
          onValueChange={onValueChange}
        />,
      );
    });

    const btn = tree!.root.find(
      (node) =>
        node.props.accessibilityRole === 'button' &&
        node.props.accessibilityLabel === 'Hide archived accounts, on',
    );
    expect(tree!.root.findByProps({ name: 'eye-off-outline' })).toBeTruthy();

    act(() => {
      btn.props.onPress();
    });
    expect(onValueChange).toHaveBeenCalledWith(false);
  });
});

function StackHeaderHarness({
  onApplyCashback,
}: {
  onApplyCashback?: () => void;
}) {
  useHideArchivedAccountsStackHeader(
    {
      hideArchivedAccounts: false,
      setHideArchivedAccounts: () => undefined,
    },
    onApplyCashback ? { onApplyCashback } : undefined,
  );
  return null;
}

describe('useHideArchivedAccountsStackHeader', () => {
  beforeEach(() => {
    mockSetOptions.mockClear();
  });

  it('uses a price-tag for Apply cashback %, not a gift', () => {
    act(() => {
      renderer.create(
        <StackHeaderHarness onApplyCashback={() => undefined} />,
      );
    });

    const headerRight = mockSetOptions.mock.calls[0][0]
      .headerRight as () => React.ReactElement;
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(headerRight());
    });

    expect(
      tree!.root.findByProps({ accessibilityLabel: 'Apply cashback %' }),
    ).toBeTruthy();
    expect(tree!.root.findByProps({ name: 'pricetag-outline' })).toBeTruthy();
    expect(tree!.root.findAllByProps({ name: 'gift-outline' })).toHaveLength(0);
  });

  it('omits the apply ring when the report is not cashback', () => {
    act(() => {
      renderer.create(<StackHeaderHarness />);
    });

    const headerRight = mockSetOptions.mock.calls[0][0]
      .headerRight as () => React.ReactElement;
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(headerRight());
    });

    expect(
      tree!.root.findAll(
        (node) => node.props.accessibilityLabel === 'Apply cashback %',
      ),
    ).toHaveLength(0);
  });
});
