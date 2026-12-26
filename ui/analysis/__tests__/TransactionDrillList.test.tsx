import * as fs from 'node:fs';
import * as path from 'node:path';
import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';

import type { AnalysisLine } from '@/domain/analysis';

import { LedgerTxnDivider } from '@/ui/components/LedgerDaySectionList';

import { TransactionDrillList } from '../TransactionDrillList';

const root = path.join(__dirname, '../../..');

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

function renderList(
  props: Partial<React.ComponentProps<typeof TransactionDrillList>> = {},
) {
  let tree: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <TransactionDrillList
        title="Food"
        subtitle="August"
        currencySymbol="₹"
        amountDisplayFormat="indian"
        dateDisplayFormat="DD-MMM-YYYY"
        transactions={[
          line({ transactionId: 'tx1' }),
          line({ transactionId: 'tx2' }),
        ]}
        onPressTransaction={() => {}}
        {...props}
      />,
    );
  });
  return tree!;
}

describe('TransactionDrillList', () => {
  it('draws a divider between two same-day cards on a full page', () => {
    const tree = renderList({
      groupByDay: true,
      compactHeader: true,
      showTitle: false,
    });
    expect(tree.root.findAllByType(LedgerTxnDivider)).toHaveLength(1);
  });

  it('full page hides the title (stack header owns it) and keeps subtitle + count', () => {
    const tree = renderList({
      transactions: [line()],
      groupByDay: true,
      compactHeader: true,
      showTitle: false,
    });
    const texts = tree.root.findAllByType(Text).map((node) => node.props.children);
    expect(texts.join(' ')).toContain('August · 1 transaction');
    expect(texts.join(' ')).not.toContain('Food');
  });

  it('hosted pane renders its own title and emoji', () => {
    const tree = renderList({
      variant: 'hosted',
      showTitle: true,
      compactHeader: true,
      groupByDay: true,
      titleIcon: '🍔',
      transactions: [line()],
    });
    const texts = tree.root
      .findAllByType(Text)
      .map((node) => node.props.children)
      .join(' ');
    expect(texts).toContain('Food');
  });

  it('restores a larger Load-next window from the hosted Back snapshot', () => {
    const transactions = Array.from({ length: 45 }, (_, i) =>
      line({ transactionId: `tx${i}` }),
    );
    const tree = renderList({
      transactions,
      groupByDay: true,
      compactHeader: true,
      restoreFrom: { scrollY: 0, visibleLimit: 80 },
    });
    const texts = tree.root
      .findAllByType(Text)
      .map((node) => node.props.children)
      .join(' ');
    expect(texts).toContain('45 transactions');
    expect(texts).not.toContain('Showing 40 of 45');
  });

  it('drill list + page never nest a Modal; the three drill routes exist', () => {
    for (const file of [
      'ui/analysis/TransactionDrillList.tsx',
      'ui/analysis/TransactionDrillPage.tsx',
      'ui/analysis/AnalysisTransactionPane.tsx',
    ]) {
      const src = fs.readFileSync(path.join(root, file), 'utf8');
      expect(src).not.toMatch(/<CenteredOverlay\b/);
      expect(src).not.toContain('<Modal');
    }
    const page = fs.readFileSync(
      path.join(root, 'ui/analysis/TransactionDrillPage.tsx'),
      'utf8',
    );
    expect(page).toContain("edges={['left', 'right', 'bottom']}");
    expect(
      fs.existsSync(path.join(root, 'ui/analysis/AnalysisTransactionSheet.tsx')),
    ).toBe(false);
    for (const route of [
      'app/analysis/transactions.tsx',
      'app/cards/statement-transactions.tsx',
      'app/budget/transactions.tsx',
    ]) {
      expect(fs.existsSync(path.join(root, route))).toBe(true);
    }
  });
});
