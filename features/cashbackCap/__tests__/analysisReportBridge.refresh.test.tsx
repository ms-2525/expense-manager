/**
 * Analysis cap buckets stay on screen when a later cap load fails.
 */

import React from 'react';
import { Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import type { ReactTestInstance } from 'react-test-renderer';

import { DEFAULT_DATE_DISPLAY_FORMAT } from '@/domain/dates';
import { DEFAULT_AMOUNT_DISPLAY_FORMAT } from '@/domain/money';

jest.mock('@/storage/local', () => ({
  openAppDatabase: jest.fn(async () => ({})),
}));

jest.mock('@/ui/hooks/useNoticeDialog', () => ({
  useNoticeDialog: () => ({
    showError: jest.fn(),
    noticeDialog: null,
  }),
}));

jest.mock('@/features/cashbackCap/host/analysisReport', () => ({
  buildCashbackCapReportContext: jest.fn(),
}));

jest.mock('@/features/cashbackCap/ui/CashbackCapBucketsSection', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    CashbackCapBucketsSection: () => <View testID="cap-buckets" />,
  };
});

jest.mock('@/ui/analysis/AnalysisCashbackReport', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    AnalysisCashbackReport: () => <View testID="cashback-report" />,
  };
});

jest.mock('@/features/cashbackCap/ui/CashbackCapReversalEditorSheet', () => ({
  CashbackCapReversalEditorSheet: () => null,
}));

import { buildCashbackCapReportContext } from '@/features/cashbackCap/host/analysisReport';

import { CashbackCapAnalysisReportBridge } from '../ui/CashbackCapAnalysisReportBridge';

const loadCaps = buildCashbackCapReportContext as jest.Mock;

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

function bridge(windowEndIso: string): React.ReactElement {
  return (
    <CashbackCapAnalysisReportBridge
      userId="user-1"
      report={{ rows: [] } as never}
      analysisLines={[]}
      windowStartIso="2026-07-01"
      windowEndIso={windowEndIso}
      fyStartMonth={4}
      accounts={[]}
      currencySymbol="₹"
      amountDisplayFormat={DEFAULT_AMOUNT_DISPLAY_FORMAT}
      dateDisplayFormat={DEFAULT_DATE_DISPLAY_FORMAT}
      selectedRates={[]}
      onSelectedRatesChange={() => undefined}
      onPressLine={() => undefined}
    />
  );
}

describe('Cashback cap analysis bridge refresh', () => {
  beforeEach(() => {
    loadCaps.mockReset();
  });

  it('keeps the buckets and shows the error inline when a reload fails', async () => {
    loadCaps.mockResolvedValue({
      capResult: { buckets: [{ id: 'b1' }] },
      adjustedReport: { rows: [] },
    });
    let tree: renderer.ReactTestRenderer | null = null;
    await act(async () => {
      tree = renderer.create(bridge('2026-07-31'));
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(tree!.root.findByProps({ testID: 'cap-buckets' })).toBeTruthy();
    expect(tree!.root.findByProps({ testID: 'cashback-report' })).toBeTruthy();

    loadCaps.mockRejectedValue(new Error('disk'));
    await act(async () => {
      tree!.update(bridge('2026-08-31'));
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(tree!.root.findByProps({ testID: 'cap-buckets' })).toBeTruthy();
    expect(tree!.root.findByProps({ testID: 'cashback-report' })).toBeTruthy();
    expect(allText(tree!)).toContain('disk');
    expect(
      tree!.root.findAllByProps({ title: 'Could not load cap rules' }),
    ).toHaveLength(0);
  });

  it('shows the cap error card when the first load fails', async () => {
    loadCaps.mockRejectedValue(new Error('disk'));
    let tree: renderer.ReactTestRenderer | null = null;
    await act(async () => {
      tree = renderer.create(bridge('2026-07-31'));
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(tree!.root.findAllByProps({ testID: 'cap-buckets' })).toHaveLength(0);
    expect(tree!.root.findByProps({ title: 'Could not load cap rules' })).toBeTruthy();
    expect(tree!.root.findByProps({ testID: 'cashback-report' })).toBeTruthy();
    expect(allText(tree!)).toContain('disk');
  });
});
