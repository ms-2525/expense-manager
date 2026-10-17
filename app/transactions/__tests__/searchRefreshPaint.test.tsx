/**
 * Search keeps the last results when a later load fails.
 * Full-screen Try again only when nothing has loaded.
 */

import React from 'react';
import { Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import type { ReactTestInstance } from 'react-test-renderer';

type FocusBag = { current: (() => void) | null };

jest.mock('expo-router', () => {
  const React = require('react');
  const bag: FocusBag = { current: null };
  (globalThis as { __searchFocus?: FocusBag }).__searchFocus = bag;
  return {
    useRouter: () => ({ push: jest.fn(), back: jest.fn() }),
    useLocalSearchParams: () => ({}),
    useFocusEffect: (cb: () => void) => {
      React.useEffect(() => {
        bag.current = cb;
        cb();
      }, [cb]);
    },
  };
});

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

jest.mock('@/storage/mode/DataModeContext', () => ({
  useDataMode: () => ({ userId: 'user-1' }),
}));

jest.mock('@/storage/local', () => ({
  openAppDatabase: jest.fn(async () => ({})),
  listTransactionsForSearch: jest.fn(async () => []),
  listLinkParticipantIds: jest.fn(async () => new Set()),
  listTransactionIdsWithAttachments: jest.fn(async () => new Set()),
  listAccountsIncludingArchived: jest.fn(async () => []),
  listCategories: jest.fn(async () => []),
  listAllSubcategories: jest.fn(async () => []),
  listPayees: jest.fn(async () => []),
  listPaymentModes: jest.fn(async () => []),
  listTags: jest.fn(async () => []),
}));

jest.mock('@/storage/local/profile', () => ({
  getUserProfile: jest.fn(async () => null),
}));

jest.mock('@/ui/navigation/useEnterTransitionReady', () => ({
  useEnterTransitionReady: () => true,
}));

jest.mock('@/ui/components/Screen', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    Screen: ({ children }: { children: React.ReactNode }) => (
      <View testID="search-screen">{children}</View>
    ),
  };
});

jest.mock('@/ui/components/LedgerDaySectionList', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    LedgerDaySectionList: () => <View testID="search-list" />,
    LedgerDaySectionListEmpty: ({
      children,
    }: {
      children: React.ReactNode;
    }) => <>{children}</>,
  };
});

jest.mock('@/ui/components/TransactionFilterSheet', () => ({
  TransactionFilterSheet: () => null,
}));

jest.mock('@/ui/components/TransactionSearchQueryField', () => ({
  TransactionSearchQueryField: () => null,
}));

jest.mock('@/ui/components/AppHeader', () => ({
  HeaderIconButton: () => null,
}));

import { listTransactionsForSearch } from '@/storage/local';

import SearchScreen from '../search';

const search = listTransactionsForSearch as jest.Mock;

function searchFocus(): FocusBag {
  return (globalThis as { __searchFocus?: FocusBag }).__searchFocus!;
}

const spend = {
  id: 't1',
  displayId: 'T-1',
  transactionDate: '2026-07-15',
  type: 'expense' as const,
  remarks: null,
  amountMinor: 100,
  outflowAccountId: 'card-1',
  inflowAccountId: null,
  categoryId: null,
  subcategoryId: null,
  payeeId: null,
  paymentModeId: null,
  linkedTransactionId: null,
  isReconciled: false,
  status: 'manual' as const,
  tagIds: [] as string[],
  categoryIsInvestment: false,
  categoryName: null,
  subcategoryName: null,
  categoryIcon: null,
  subcategoryIcon: null,
  paymentModeName: null,
  payeeName: 'Swiggy',
  tagNames: [] as string[],
  accountLabel: 'Card',
  accountIcon: null,
  accountType: null,
  accountToIcon: null,
  accountToType: null,
  primaryAccountId: 'card-1',
  outflowAccountName: 'Card',
  inflowAccountName: null,
  accountArchived: false,
  accountToArchived: false,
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

async function mount(): Promise<renderer.ReactTestRenderer> {
  let tree: renderer.ReactTestRenderer | null = null;
  await act(async () => {
    tree = renderer.create(<SearchScreen />);
    await Promise.resolve();
    await Promise.resolve();
  });
  return tree!;
}

describe('Search refresh paint', () => {
  beforeEach(() => {
    search.mockReset();
    search.mockImplementation(async () => []);
  });

  it('keeps the list and shows the error inline when a reload fails', async () => {
    search.mockImplementation(async () => [spend]);
    const tree = await mount();
    expect(tree.root.findByProps({ testID: 'search-list' })).toBeTruthy();

    search.mockImplementation(async () => {
      throw new Error('disk');
    });
    await act(async () => {
      searchFocus().current?.();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(tree.root.findByProps({ testID: 'search-list' })).toBeTruthy();
    expect(allText(tree)).toContain('disk');
    expect(tree.root.findAllByProps({ title: 'Could not load search' })).toHaveLength(
      0,
    );
  });

  it('shows full-screen Try again when the first load fails', async () => {
    search.mockImplementation(async () => {
      throw new Error('disk');
    });
    const tree = await mount();

    expect(tree.root.findAllByProps({ testID: 'search-list' })).toHaveLength(0);
    expect(tree.root.findByProps({ title: 'Could not load search' })).toBeTruthy();
    expect(allText(tree)).toContain('disk');
    expect(tree.root.findByProps({ label: 'Try again' })).toBeTruthy();
  });
});
