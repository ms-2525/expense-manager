/**
 * Regression: Apply cashback % showed "N matches" with a blank canvas.
 * A MotionView around the flex:1 SectionList collapsed the list to 0
 * height; Cancel/Apply sat under the chips. List wrap must match Search
 * (`resultsWrap` flex:1 as a Screen child, not inside unstyled MotionView).
 */

import React from 'react';
import { StyleSheet } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import type { ReactTestInstance } from 'react-test-renderer';

jest.mock('expo-router', () => ({
  useRouter: () => ({ back: jest.fn() }),
  useLocalSearchParams: () => ({
    startIso: '2026-07-03',
    endIso: '2026-08-02',
    accountId: 'card-1',
    hideArchived: '1',
    lockAccount: '1',
  }),
  useFocusEffect: jest.fn(),
}));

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

jest.mock('@/ui/hooks/useSoftRefreshLoading', () => ({
  useSoftRefreshLoading: () => ({
    loading: false,
    setLoading: jest.fn(),
    beginSoftLoad: jest.fn(),
    markSoftPainted: jest.fn(),
    clearSoftPainted: jest.fn(),
  }),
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

import { CashbackRatesApplyScreen } from '../CashbackRatesApplyScreen';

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
  it('keeps a flex:1 chain from the match list up to the dock sibling', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<CashbackRatesApplyScreen />);
    });

    const list = tree!.root.findByProps({ testID: 'match-list' });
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
});
