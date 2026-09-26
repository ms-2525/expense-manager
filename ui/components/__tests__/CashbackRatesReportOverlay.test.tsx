import React from 'react';
import renderer, { act } from 'react-test-renderer';

import type { Account } from '@/storage/local';

jest.mock('@/ui/components/CenteredOverlay', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    CenteredOverlay: ({
      visible,
      onDismiss,
      children,
      footer,
    }: {
      visible: boolean;
      onDismiss: () => void;
      children: React.ReactNode;
      footer?: React.ReactNode;
    }) =>
      visible ? (
        <View testID="cashback-rates-overlay">
          {children}
          {footer}
          <View
            accessibilityRole="button"
            accessibilityLabel="Backdrop"
            onPress={onDismiss}
          />
        </View>
      ) : null,
  };
});

jest.mock('@/ui/analysis/AnalysisCashbackRatesReport', () => ({
  AnalysisCashbackRatesReport: () => null,
}));

jest.mock('@/storage/mode/DataModeContext', () => ({
  useDataMode: () => ({ userId: 'user-1' }),
}));

jest.mock('@/storage/local', () => ({
  openAppDatabase: async () => ({}),
  listAnalysisLines: async () => [],
}));

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

import { CashbackRatesReportOverlay } from '../CashbackRatesReportOverlay';

const ACCOUNT = {
  id: 'hdfc',
  name: 'HDFC',
  icon: '💳',
} as Account;

describe('CashbackRatesReportOverlay', () => {
  it('opens the Cashback rates sheet and Close / backdrop dismiss it', async () => {
    const onDismiss = jest.fn();
    let tree: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <CashbackRatesReportOverlay
          visible={false}
          onDismiss={onDismiss}
          account={ACCOUNT}
          dateDisplayFormat="DD-MM-YYYY"
          categoryMasterScope="global"
          payeeMasterScope="global"
        />,
      );
    });
    expect(
      tree!.root.findAll((n) => n.props.testID === 'cashback-rates-overlay'),
    ).toHaveLength(0);

    await act(async () => {
      tree!.update(
        <CashbackRatesReportOverlay
          visible
          onDismiss={onDismiss}
          account={ACCOUNT}
          dateDisplayFormat="DD-MM-YYYY"
          categoryMasterScope="global"
          payeeMasterScope="global"
        />,
      );
    });
    expect(
      tree!.root.findAll((n) => n.props.testID === 'cashback-rates-overlay')
        .length,
    ).toBeGreaterThan(0);
    const titles = tree!.root.findAll(
      (node) => node.props.children === 'Cashback rates',
    );
    expect(titles.length).toBeGreaterThan(0);

    const close = tree!.root.find(
      (node) =>
        typeof node.props.onPress === 'function' &&
        node.props.label === 'Close',
    );
    await act(async () => {
      close.props.onPress();
    });
    expect(onDismiss).toHaveBeenCalledTimes(1);

    const backdrop = tree!.root.find(
      (node) => node.props.accessibilityLabel === 'Backdrop',
    );
    await act(async () => {
      backdrop.props.onPress();
    });
    expect(onDismiss).toHaveBeenCalledTimes(2);

    await act(async () => {
      tree!.unmount();
    });
  });
});
