/**
 * Regression: Apply cashback % showed "N matches" with a blank canvas.
 * A MotionView around the flex:1 SectionList collapsed the list to 0
 * height; Cancel/Apply sat under the chips. List wrap must match Search
 * (`resultsWrap` flex:1 as a Screen child, not inside unstyled MotionView).
 */

import React from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import type { ReactTestInstance } from 'react-test-renderer';

type CashbackFocus = { current: (() => void) | null };

jest.mock('expo-router', () => {
  const React = require('react');
  const bag: CashbackFocus = { current: null };
  (globalThis as { __cashbackFocus?: CashbackFocus }).__cashbackFocus = bag;
  return {
    useRouter: () => ({ back: jest.fn() }),
    useLocalSearchParams: () => ({
      startIso: '2026-07-03',
      endIso: '2026-08-02',
      accountId: 'card-1',
      hideArchived: '1',
      lockAccount: '1',
    }),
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
  listCashbackRates: jest.fn(async () => []),
  getMasterScopeMap: jest.fn(async () => ({ cashback_rate: 'global' })),
  updateTransactionsCashbackPercentBp: jest.fn(),
}));

jest.mock('@/storage/local/profile', () => ({
  getUserProfile: jest.fn(async () => null),
}));

jest.mock('@/ui/navigation/useEnterTransitionReady', () => ({
  useEnterTransitionReady: () => true,
}));

jest.mock('@/ui/hooks/useNoticeDialog', () => ({
  useNoticeDialog: () => ({
    showError: jest.fn(),
    showNotice: jest.fn(),
    dismissNotice: jest.fn(),
    noticeDialog: null,
  }),
}));

jest.mock('@/ui/components/Screen', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    Screen: ({ children }: { children: React.ReactNode }) => (
      <View testID="apply-screen">{children}</View>
    ),
  };
});

jest.mock('@/ui/components/LedgerDaySectionList', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    LedgerDaySectionList: ({ style }: { style?: object }) => (
      <View testID="match-list" style={style} />
    ),
    LedgerDaySectionListEmpty: ({
      children,
    }: {
      children: React.ReactNode;
    }) => <>{children}</>,
  };
});

jest.mock('@/ui/components/formFooterStyles', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    FormFooter: () => <View testID="apply-dock" />,
  };
});

jest.mock('@/ui/components/TransactionFilterSheet', () => ({
  TransactionFilterSheet: () => null,
}));

jest.mock('@/ui/components/WarningDialog', () => ({
  WarningDialog: () => null,
}));

jest.mock('@/ui/components/TransactionSearchActiveChipStrip', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    TransactionSearchActiveChipStrip: () => <View testID="chips" />,
  };
});

jest.mock('@/ui/components/AppHeader', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    HeaderIconButton: () => <View />,
  };
});

import { listTransactionsForSearch } from '@/storage/local';

import { CashbackRatesApplyScreen } from '../CashbackRatesApplyScreen';

const search = listTransactionsForSearch as jest.Mock;

function cashbackFocus(): CashbackFocus {
  return (globalThis as { __cashbackFocus?: CashbackFocus }).__cashbackFocus!;
}

/** Enough for the in-memory pool. The list itself is mocked. */
const spend = {
  id: 't1',
  displayId: 'T-1',
  transactionDate: '2026-07-15',
  type: 'expense',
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
  status: 'manual',
  tagIds: [] as string[],
  categoryIsInvestment: false,
  cashbackPercentBp: null,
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

async function mountApply() {
  let tree: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(<CashbackRatesApplyScreen />);
  });
  return tree!;
}

function flattenFlex(style: unknown): number | undefined {
  if (style == null) return undefined;
  const flat = StyleSheet.flatten(
    style as Parameters<typeof StyleSheet.flatten>[0],
  );
  return (flat as { flex?: number } | undefined)?.flex;
}

function ancestors(node: ReactTestInstance): ReactTestInstance[] {
  const out: ReactTestInstance[] = [];
  let n = node.parent;
  while (n) {
    out.push(n);
    n = n.parent;
  }
  return out;
}

describe('CashbackRatesApplyScreen list fill', () => {
  beforeEach(() => {
    search.mockReset();
    search.mockImplementation(async () => []);
  });

  it('keeps a flex:1 chain from the match list up to the dock sibling', async () => {
    const tree = await mountApply();

    const list = tree.root.findByProps({ testID: 'match-list' });
    const dock = tree!.root.findByProps({ testID: 'apply-dock' });

    const dockAncestors = new Set(ancestors(dock));
    dockAncestors.add(dock);

    const untilShared: ReactTestInstance[] = [];
    for (const node of [list, ...ancestors(list)]) {
      if (dockAncestors.has(node)) break;
      untilShared.push(node);
    }

    expect(untilShared.length).toBeGreaterThan(0);
    for (const node of untilShared) {
      expect(flattenFlex(node.props.style)).toBe(1);
    }
  });

  it('shows the spinner on first load, then the list', async () => {
    let release: (rows: unknown[]) => void = () => undefined;
    search.mockImplementation(
      () =>
        new Promise((resolve) => {
          release = resolve;
        }),
    );

    const tree = await mountApply();
    expect(tree.root.findAllByType(ActivityIndicator).length).toBeGreaterThan(0);
    expect(tree.root.findAllByProps({ testID: 'match-list' })).toHaveLength(0);

    await act(async () => {
      release([spend]);
    });

    expect(tree.root.findByProps({ testID: 'match-list' })).toBeTruthy();
    expect(tree.root.findAllByType(ActivityIndicator)).toHaveLength(0);
    expect(allText(tree)).not.toContain('Could not load search');
  });

  it('keeps the list and shows the error inline when a reload fails', async () => {
    search.mockImplementation(async () => [spend]);
    const tree = await mountApply();
    expect(tree.root.findByProps({ testID: 'match-list' })).toBeTruthy();

    search.mockImplementation(async () => {
      throw new Error('disk');
    });
    await act(async () => {
      cashbackFocus().current?.();
    });

    expect(tree.root.findByProps({ testID: 'match-list' })).toBeTruthy();
    expect(allText(tree)).toContain('disk');
    expect(tree.root.findAllByProps({ title: 'Could not load search' })).toHaveLength(
      0,
    );
    expect(tree.root.findAllByProps({ label: 'Try again' })).toHaveLength(0);
  });

  it('shows full-screen Try again when a load fails and there are no rows', async () => {
    search.mockImplementation(async () => {
      throw new Error('disk');
    });
    const tree = await mountApply();

    expect(tree.root.findAllByProps({ testID: 'match-list' })).toHaveLength(0);
    expect(tree.root.findByProps({ title: 'Could not load search' })).toBeTruthy();
    expect(allText(tree)).toContain('disk');
    expect(tree.root.findByProps({ label: 'Try again' })).toBeTruthy();
  });
});
