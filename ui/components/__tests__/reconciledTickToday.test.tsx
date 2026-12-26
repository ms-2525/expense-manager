import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { AccountCard } from '@/ui/components/AccountCard';
import { GradientSurface } from '@/ui/components/GradientSurface';
import { LastTxnMetricTitle } from '@/ui/components/LastTxnMetricTitle';
import {
  TransactionLedgerCard,
  type TransactionLedgerCardLine,
} from '@/ui/components/TransactionLedgerCard';
import { colors } from '@/ui/theme/tokens';

function styleEntries(style: unknown): Record<string, unknown>[] {
  if (style == null) return [];
  if (Array.isArray(style)) return style.flatMap(styleEntries);
  if (typeof style === 'object') return [style as Record<string, unknown>];
  return [];
}

function reconciledBadges(tree: renderer.ReactTestRenderer) {
  return tree.root.findAll(
    (node) =>
      typeof node.type === 'string' &&
      node.props.accessibilityRole === 'image' &&
      node.props.accessibilityLabel === 'Reconciled',
  );
}

function expectGreenTick(tree: renderer.ReactTestRenderer, visible: boolean) {
  const badges = reconciledBadges(tree);
  expect(badges).toHaveLength(visible ? 1 : 0);
  if (!visible) return;
  expect(
    styleEntries(badges[0]!.props.style).some(
      (entry) => entry.backgroundColor === colors.reconciledMark,
    ),
  ).toBe(true);
}

function lastTxnLabel(tree: renderer.ReactTestRenderer): string {
  const row = tree.root.find(
    (node) =>
      typeof node.props.accessibilityLabel === 'string' &&
      String(node.props.accessibilityLabel).startsWith('Last txn'),
  );
  return String(row.props.accessibilityLabel);
}

function line(
  partial: Partial<TransactionLedgerCardLine> &
    Pick<TransactionLedgerCardLine, 'type'>,
): TransactionLedgerCardLine {
  return {
    categoryName: partial.type === 'transfer' ? null : 'Food',
    cashbackPercentBp: null,
    rewardPointValuePaise: null,
    tagNames: [],
    deltaMinor: partial.type === 'income' ? 1000 : -300,
    balanceAfterMinor: 10_000,
    ...partial,
  };
}

describe('green reconciled tick on the account list and Home', () => {
  it.each([
    ['expense', false],
    ['expense', true],
    ['income', false],
    ['income', true],
    ['transfer', false],
    ['transfer', true],
  ] as const)(
    '%s line with tick %s shows the green mark only when ticked',
    (type, isReconciled) => {
      const cardLine = line({
        type,
        isReconciled,
        categoryIsInvestment: false,
        counterpartyAccountName: type === 'transfer' ? 'Cash' : null,
      });
      let tree: renderer.ReactTestRenderer;
      act(() => {
        tree = renderer.create(
          <TransactionLedgerCard
            line={cardLine}
            amountMinor={cardLine.deltaMinor ?? 0}
            currencySymbol="₹"
            amountDisplayFormat="indian"
            onPress={() => undefined}
          />,
        );
      });
      expectGreenTick(tree!, isReconciled);
    },
  );

  it('an investment expense still shows the same green mark when ticked', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <TransactionLedgerCard
          line={line({
            type: 'expense',
            isReconciled: true,
            categoryIsInvestment: true,
          })}
          amountMinor={-300}
          currencySymbol="₹"
          amountDisplayFormat="indian"
          onPress={() => undefined}
        />,
      );
    });
    expectGreenTick(tree!, true);
  });

  it('a line with no tick flag hides the green mark', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <TransactionLedgerCard
          line={line({ type: 'expense' })}
          amountMinor={-300}
          currencySymbol="₹"
          amountDisplayFormat="indian"
          onPress={() => undefined}
        />,
      );
    });
    expectGreenTick(tree!, false);
  });

  it.each([
    [false, 'custom'],
    [true, 'reconciled'],
  ] as const)(
    'Home account card uses %s reconciled variant',
    (reconciled, expectedVariant) => {
      let tree: renderer.ReactTestRenderer;
      act(() => {
        tree = renderer.create(
          <AccountCard
            account={
              {
                id: 'a1',
                name: 'Bank',
                type: 'Bank',
                icon: null,
                openingAsOfDate: '2026-02-01',
                isCreditCard: false,
              } as never
            }
            balanceMinor={10000}
            currencySymbol="₹"
            variant="home"
            lastTransactionDate="2026-02-01"
            lastTransactionReconciled={reconciled}
            onPress={() => undefined}
          />,
        );
      });
      const surface = tree!.root.findByType(GradientSurface);
      expect(surface.props.variant).toBe(expectedVariant);
    },
  );

  it.each([
    [false, '2026-02-01'],
    [true, '2026-02-01'],
    [false, null],
    [true, null],
  ] as const)(
    'Home Last txn tick %s with date %s',
    (reconciled, lastTxnIso) => {
      let tree: renderer.ReactTestRenderer;
      act(() => {
        tree = renderer.create(
          <LastTxnMetricTitle lastTxnIso={lastTxnIso} reconciled={reconciled} />,
        );
      });
      expectGreenTick(tree!, reconciled);
      const label = lastTxnLabel(tree!);
      expect(label.startsWith('Last txn')).toBe(true);
      expect(label.endsWith(', reconciled')).toBe(reconciled);
    },
  );
});
