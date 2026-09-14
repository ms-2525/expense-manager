import React from 'react';
import renderer, { act } from 'react-test-renderer';

import type { AnalysisLine } from '@/domain/analysis';
import { colors } from '@/ui/theme/tokens';

import { AnalysisTransactionSheet } from '../AnalysisTransactionSheet';
import { LedgerTxnDivider } from '@/ui/components/LedgerDaySectionList';

jest.mock('@/ui/components/CenteredOverlay', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    CenteredOverlay: ({
      children,
      cardStyle,
    }: {
      children: React.ReactNode;
      cardStyle?: object;
    }) => (
      <View testID="overlay" style={cardStyle}>
        {children}
      </View>
    ),
  };
});

jest.mock('@/ui/hooks/useReopenSheetAfterManageGear', () => ({
  useReopenSheetAfterManageGear: () => ({
    pressSheetGear: (run: () => void) => run(),
  }),
}));

jest.mock('@/ui/components/GlobalTransactionLedgerCard', () => {
  const React = require('react');
  const { Text } = require('react-native');
  return {
    GlobalTransactionLedgerCard: ({
      item,
    }: {
      item: { accountLabel: string };
    }) => <Text>{item.accountLabel}</Text>,
  };
});

function line(overrides: Partial<AnalysisLine> = {}): AnalysisLine {
  return {
    transactionId: 'tx1',
    transactionDate: '2026-08-10',
    type: 'expense',
    amountMinor: 1000,
    accountId: 'a1',
    accountName: 'HDFC',
    accountIcon: null,
    accountType: 'Bank',
    accountArchived: false,
    counterAccountId: null,
    counterAccountName: null,
    counterAccountIcon: null,
    counterAccountType: null,
    counterAccountArchived: false,
    categoryId: 'c1',
    categoryName: 'Food',
    categoryIcon: '🍽',
    categoryIsInvestment: false,
    subcategoryId: 's1',
    subcategoryName: 'Lunch',
    subcategoryIcon: null,
    paymentModeId: null,
    paymentModeName: null,
    payeeId: null,
    payeeName: null,
    tagIds: [],
    tagNames: [],
    remarks: null,
    isLinked: false,
    isReconciled: false,
    cashbackPercentBp: 0,
    rewardPointValuePaise: 100,
    status: 'manual',
    hasAttachment: false,
    ...overrides,
  };
}

const sheetProps = {
  visible: true,
  title: 'Food',
  subtitle: 'August',
  currencySymbol: '₹',
  amountDisplayFormat: 'indian' as const,
  dateDisplayFormat: 'DD-MMM-YYYY' as const,
  onClose: () => {},
  onReopen: () => {},
  onPressTransaction: () => {},
};

describe('AnalysisTransactionSheet list chrome', () => {
  it('uses the Screen canvas and a divider between two same-day cards', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <AnalysisTransactionSheet
          {...sheetProps}
          groupByDay
          compactHeader
          transactions={[
            line({ transactionId: 'tx1' }),
            line({ transactionId: 'tx2' }),
          ]}
        />,
      );
    });
    const overlay = tree!.root.findByProps({ testID: 'overlay' });
    expect(overlay.props.style).toEqual({
      backgroundColor: colors.background,
    });
    expect(tree!.root.findAllByType(LedgerTxnDivider)).toHaveLength(1);
  });
});
