import type { ReactElement } from 'react';
import { StyleSheet, Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import {
  isSettledForStatus,
  type CreditCardCycleSnapshot,
  type CreditCardStatusResult,
  type HubLastStatement,
} from '@/domain/creditCardStatus';
import { colors } from '@/ui/theme/tokens';

import { CardsCycleCard } from '../CardsCycleCard';
import { CardsHubCard } from '../CardsHubCard';

/** Same band as statusPresentation: settled below ₹1, unpaid at ₹1. */
const CASES = [
  { pendingMinor: 0, settled: true },
  { pendingMinor: 99, settled: true },
  { pendingMinor: 100, settled: false },
] as const;

function lastStatement(pendingMinor: number): HubLastStatement {
  return {
    periodStartIso: '2026-07-01',
    periodEndIso: '2026-07-31',
    statementDateIso: '2026-07-31',
    statementDays: -10,
    dueDateIso: '2026-08-20',
    dueMinor: 5_000_00,
    paidMinor: 5_000_00 - pendingMinor,
    pendingMinor,
    // Overdue skips the due-soon icon. This test is the pending amount colour.
    status: { kind: 'overdue', days: 5 },
  };
}

function hubStatus(pendingMinor: number): CreditCardStatusResult {
  return {
    incomplete: false,
    outstandingMinor: 1_000_00,
    outstandingDisplayMinor: -1_000_00,
    cycles: [],
    hub: {
      accountId: 'a1',
      name: 'Card',
      icon: null,
      archived: false,
      incomplete: false,
      outstandingMinor: 1_000_00,
      outstandingDisplayMinor: -1_000_00,
      current: null,
      last: lastStatement(pendingMinor),
      limit: null,
    },
  };
}

function cycle(pendingMinor: number): CreditCardCycleSnapshot {
  return {
    id: 'c1',
    color: 'red',
    isOpen: false,
    periodStartIso: '2026-07-01',
    periodEndIso: '2026-07-31',
    statementDateIso: '2026-07-31',
    dueDateIso: '2026-08-20',
    cfMinor: 1_00,
    activityMinor: 5_000_00,
    dueMinor: 5_000_00,
    paidMinor: 5_000_00 - pendingMinor,
    pendingMinor,
    balancePositionMinor: null,
    cashbackMinor: 2_00,
    lastPaymentDateIso: '2026-08-01',
    fullyPaidDateIso: null,
    paidLate: false,
    lateByDays: null,
    daysPending: 5,
    daysPendingKind: 'due_in',
    statementDays: null,
    dueDays: null,
    coveredByPrior: null,
  };
}

function textOf(node: renderer.ReactTestInstance): string {
  const children: unknown = node.props.children;
  if (typeof children === 'string' || typeof children === 'number') {
    return String(children);
  }
  if (Array.isArray(children)) {
    return children
      .filter((child) => typeof child === 'string' || typeof child === 'number')
      .map(String)
      .join('');
  }
  return '';
}

function pendingAmountColor(tree: renderer.ReactTestRenderer): string | undefined {
  const label = tree.root
    .findAllByType(Text)
    .find((node) => textOf(node) === 'Pending');
  const column = label?.parent;
  const value = column
    ?.findAllByType(Text)
    .find((node) => node !== label && textOf(node).startsWith('₹'));
  const flat = StyleSheet.flatten(value?.props.style);
  return typeof flat?.color === 'string' ? flat.color : undefined;
}

function render(element: ReactElement): renderer.ReactTestRenderer {
  let tree: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(element);
  });
  return tree!;
}

describe('card tile pending colour', () => {
  it.each(CASES)(
    'hub pending $pendingMinor paise follows isSettledForStatus',
    ({ pendingMinor, settled }) => {
      expect(isSettledForStatus(pendingMinor)).toBe(settled);
      const tree = render(
        <CardsHubCard
          status={hubStatus(pendingMinor)}
          currencySymbol="₹"
          dateDisplayFormat="DD-MM-YYYY"
          amountDisplayFormat="indian"
        />,
      );
      expect(pendingAmountColor(tree)).toBe(
        settled ? colors.moneyPositive : colors.moneyNegative,
      );
    },
  );

  it.each(CASES)(
    'cycle pending $pendingMinor paise follows isSettledForStatus',
    ({ pendingMinor, settled }) => {
      expect(isSettledForStatus(pendingMinor)).toBe(settled);
      const tree = render(
        <CardsCycleCard
          cycle={cycle(pendingMinor)}
          currencySymbol="₹"
          dateDisplayFormat="DD-MM-YYYY"
          amountDisplayFormat="indian"
        />,
      );
      expect(pendingAmountColor(tree)).toBe(
        settled ? colors.moneyPositive : colors.moneyNegative,
      );
    },
  );

  it('hub tile header does not show the ledger outstanding beside the name', () => {
    const tree = render(
      <CardsHubCard
        status={hubStatus(0)}
        currencySymbol="₹"
        dateDisplayFormat="DD-MM-YYYY"
        amountDisplayFormat="indian"
      />,
    );
    const moneyTexts = tree.root
      .findAllByType(Text)
      .map(textOf)
      .filter((text) => text.startsWith('-₹'));
    expect(moneyTexts).toEqual([]);
  });
});
