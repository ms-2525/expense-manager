/**
 * Ticket 03 — one green tick per row, whatever the reason.
 * The Bank check tick draws the same badge as the hand tick, never a second one.
 */

import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { GlobalTransactionLedgerCard } from '@/ui/components/GlobalTransactionLedgerCard';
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

function expectGreenTickCount(
  tree: renderer.ReactTestRenderer,
  count: number,
) {
  const badges = reconciledBadges(tree);
  expect(badges).toHaveLength(count);
  if (count === 0) return;
  expect(
    styleEntries(badges[0]!.props.style).some(
      (entry) => entry.backgroundColor === colors.reconciledMark,
    ),
  ).toBe(true);
}

function line(
  partial: Partial<TransactionLedgerCardLine>,
): TransactionLedgerCardLine {
  return {
    type: 'expense',
    categoryName: 'Food',
    cashbackPercentBp: null,
    rewardPointValuePaise: null,
    tagNames: [],
    deltaMinor: -300,
    balanceAfterMinor: 10_000,
    ...partial,
  };
}

const CARD_BASE = {
  amountMinor: -300,
  currencySymbol: '₹',
  amountDisplayFormat: 'indian' as const,
  onPress: () => undefined,
};

describe('one green tick when either reason applies', () => {
  it.each([
    ['no reason', false, false, 0],
    ['hand tick only', true, false, 1],
    ['bank check tick only', false, true, 1],
    ['both reasons', true, true, 1],
  ] as const)(
    '%s',
    (_label, isReconciled, bankCheckTick, count) => {
      let tree: renderer.ReactTestRenderer;
      act(() => {
        tree = renderer.create(
          <TransactionLedgerCard
            line={line({ isReconciled, bankCheckTick })}
            {...CARD_BASE}
          />,
        );
      });
      expectGreenTickCount(tree!, count);
    },
  );

  it('an investment expense shows the same single badge from a bank day', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <TransactionLedgerCard
          line={line({ categoryIsInvestment: true, bankCheckTick: true })}
          {...CARD_BASE}
        />,
      );
    });
    expectGreenTickCount(tree!, 1);
  });

  it('a transfer row shows the badge when its account’s day matched', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <TransactionLedgerCard
          line={line({
            type: 'transfer',
            categoryName: null,
            counterpartyAccountName: 'Cash',
            bankCheckTick: true,
          })}
          {...CARD_BASE}
        />,
      );
    });
    expectGreenTickCount(tree!, 1);
  });
});

describe('global card passes the second reason through', () => {
  const item = {
    type: 'expense' as const,
    amountMinor: -300,
    accountLabel: 'HDFC',
  };

  it('bank check tick shows the existing badge', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <GlobalTransactionLedgerCard item={{ ...item, bankCheckTick: true }} {...CARD_BASE} />,
      );
    });
    expectGreenTickCount(tree!, 1);
  });

  it('hand tick and bank tick together still show one badge', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <GlobalTransactionLedgerCard
          item={{ ...item, isReconciled: true, bankCheckTick: true }}
          {...CARD_BASE}
        />,
      );
    });
    expectGreenTickCount(tree!, 1);
  });

  it('no reason shows no badge', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <GlobalTransactionLedgerCard item={item} {...CARD_BASE} />,
      );
    });
    expectGreenTickCount(tree!, 0);
  });
});
