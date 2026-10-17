/**
 * Account-wise doorway keeps the last account list when a return fails.
 */

import React from 'react';
import { Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import type { ReactTestInstance } from 'react-test-renderer';

type FocusBag = { current: (() => void) | null };

jest.mock('expo-router', () => {
  const React = require('react');
  const bag: FocusBag = { current: null };
  (globalThis as { __pickerFocus?: FocusBag }).__pickerFocus = bag;
  return {
    useRouter: () => ({ push: jest.fn() }),
    useFocusEffect: (cb: () => void) => {
      React.useEffect(() => {
        bag.current = cb;
        cb();
      }, [cb]);
    },
  };
});

jest.mock('@/ui/components/Screen', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    Screen: ({ children }: { children: React.ReactNode }) => (
      <View testID="picker-screen">{children}</View>
    ),
  };
});

jest.mock('@/storage/mode/DataModeContext', () => ({
  useDataMode: () => ({ userId: 'user-1' }),
}));

jest.mock('@/storage/local', () => ({
  openAppDatabase: jest.fn(async () => ({})),
  listAccounts: jest.fn(),
  listAccountTypes: jest.fn(async () => []),
  countMasterRows: jest.fn(async () => 1),
}));

jest.mock('@/storage/local/profile', () => ({
  getUserProfile: jest.fn(async () => ({ groupAccountsByType: false })),
}));

import { listAccounts } from '@/storage/local';

import { MasterAccountPicker } from '@/ui/masters/MasterAccountPicker';

const accounts = listAccounts as jest.Mock;

function pickerFocus(): FocusBag {
  return (globalThis as { __pickerFocus?: FocusBag }).__pickerFocus!;
}

const axis = {
  id: 'a1',
  name: 'AXIS BANK',
  type: 'Bank',
  icon: null,
};

function textOf(node: ReactTestInstance): string {
  const children = node.props.children;
  if (typeof children === 'string' || typeof children === 'number') {
    return String(children);
  }
  if (Array.isArray(children)) {
    return children.filter((part) => typeof part === 'string').join('');
  }
  return '';
}

function allText(tree: renderer.ReactTestRenderer): string {
  return tree.root.findAllByType(Text).map(textOf).join('\n');
}

function picker(): React.ReactElement {
  return (
    <MasterAccountPicker
      entityLabel="tags"
      listPath="/settings/tags"
      masterType="tag"
      countSingular="tag"
      countPlural="tags"
    />
  );
}

async function mount(): Promise<renderer.ReactTestRenderer> {
  let tree: renderer.ReactTestRenderer | null = null;
  await act(async () => {
    tree = renderer.create(picker());
    await Promise.resolve();
    await Promise.resolve();
  });
  return tree!;
}

describe('MasterAccountPicker refresh', () => {
  beforeEach(() => {
    accounts.mockReset();
  });

  it('keeps the accounts and shows the error inline when a return fails', async () => {
    accounts.mockImplementation(async () => [axis]);
    const tree = await mount();
    expect(allText(tree)).toContain('AXIS BANK');

    accounts.mockImplementation(async () => {
      throw new Error('disk');
    });
    await act(async () => {
      pickerFocus().current?.();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(allText(tree)).toContain('AXIS BANK');
    expect(allText(tree)).toContain('disk');
    expect(tree.root.findAllByProps({ title: 'Could not load accounts' })).toHaveLength(
      0,
    );
  });

  it('shows full-screen Try again when the first load fails', async () => {
    accounts.mockImplementation(async () => {
      throw new Error('disk');
    });
    const tree = await mount();

    expect(allText(tree)).not.toContain('AXIS BANK');
    expect(tree.root.findByProps({ title: 'Could not load accounts' })).toBeTruthy();
    expect(allText(tree)).toContain('disk');
    expect(tree.root.findByProps({ label: 'Try again' })).toBeTruthy();
  });
});
