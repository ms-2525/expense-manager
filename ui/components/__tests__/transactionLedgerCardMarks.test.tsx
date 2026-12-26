import React from 'react';
import renderer, { act } from 'react-test-renderer';

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

import {
  TransactionLedgerCard,
  type TransactionLedgerCardLine,
} from '@/ui/components/TransactionLedgerCard';
import { TRANSACTION_SOURCE_ICON_SIZE } from '@/ui/components/transactionSourceIcon';
import { colors } from '@/ui/theme/tokens';

const MARK_LABELS = [
  'Linked transaction',
  'Has attachment',
  'SMS',
  'Recurring',
  'Excel import',
];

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
    ...partial,
  };
}

function renderCard(cardLine: TransactionLedgerCardLine) {
  let tree!: renderer.ReactTestRenderer;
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
  return tree;
}

function styleEntries(style: unknown): Record<string, unknown>[] {
  if (style == null) return [];
  if (Array.isArray(style)) return style.flatMap(styleEntries);
  if (typeof style === 'object') return [style as Record<string, unknown>];
  return [];
}

function isIonicons(node: renderer.ReactTestInstance): boolean {
  return (node.type as unknown) === 'Ionicons';
}

function markNodes(tree: renderer.ReactTestRenderer) {
  return tree.root.findAll(
    (node) =>
      typeof node.type === 'string' &&
      typeof node.props.accessibilityLabel === 'string' &&
      MARK_LABELS.includes(node.props.accessibilityLabel),
  );
}

function iconNames(mark: renderer.ReactTestInstance): string[] {
  return mark.findAll(isIonicons).map((node) => String(node.props.name));
}

function findMarksRow(
  mark: renderer.ReactTestInstance,
): renderer.ReactTestInstance {
  let current = mark.parent;
  while (current) {
    const styles = styleEntries(current.props.style);
    if (
      styles.some(
        (style) =>
          style.flexDirection === 'row' && style.justifyContent === 'flex-end',
      )
    ) {
      return current;
    }
    current = current.parent;
  }
  throw new Error('marks row not found');
}

describe('TransactionLedgerCard marks row', () => {
  it('shows link, attachment, and SMS marks side by side in order without absolute overlap', () => {
    const tree = renderCard(
      line({
        isLinked: true,
        hasAttachment: true,
        status: 'sms',
        remarks: 'Lunch with team',
      }),
    );
    const marks = markNodes(tree);
    expect(marks.map((node) => node.props.accessibilityLabel)).toEqual([
      'Linked transaction',
      'Has attachment',
      'SMS',
    ]);

    const row = findMarksRow(marks[0]!);
    expect(
      marks.every((mark) => row.findAll((node) => node === mark).length === 1),
    ).toBe(true);
    const rowStyles = styleEntries(row.props.style);
    expect(rowStyles.some((style) => style.flexDirection === 'row')).toBe(true);
    expect(rowStyles.some((style) => style.justifyContent === 'flex-end')).toBe(
      true,
    );
    expect(rowStyles.some((style) => style.position === 'absolute')).toBe(
      false,
    );

    expect(iconNames(marks[0]!)).toEqual(['link-outline']);
    expect(iconNames(marks[1]!)).toEqual(['document-attach-outline']);
    expect(iconNames(marks[2]!)).toEqual(['chatbubble-outline']);
    for (const mark of marks) {
      const icon = mark.find(isIonicons);
      expect(icon.props.size).toBe(TRANSACTION_SOURCE_ICON_SIZE);
      expect(icon.props.color).toBe(colors.textMuted);
    }
  });

  it.each([
    ['excel_import', 'Excel import', 'grid-outline'],
    ['recurring', 'Recurring', 'sync-outline'],
  ] as const)(
    'shows the %s source mark in the same row',
    (status, label, iconName) => {
      const tree = renderCard(
        line({ isLinked: true, hasAttachment: true, status }),
      );
      const marks = markNodes(tree);
      expect(marks.map((node) => node.props.accessibilityLabel)).toEqual([
        'Linked transaction',
        'Has attachment',
        label,
      ]);
      expect(iconNames(marks[2]!)).toEqual([iconName]);
    },
  );

  it('renders no marks row for a manual unlinked transaction without attachments', () => {
    const tree = renderCard(line({ status: 'manual' }));
    expect(markNodes(tree)).toHaveLength(0);
  });
});
