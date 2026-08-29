import React from 'react';
import { Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { emptyLedgerPeriodTotals } from '@/domain/money';
import { LedgerDaySectionHeader } from '@/ui/components/LedgerDaySectionHeader';
import { LedgerPeriodTotalsRow } from '@/ui/components/LedgerPeriodTotalsRow';

function styleHas(style: unknown, key: string, value: unknown): boolean {
  if (style == null) return false;
  if (Array.isArray(style)) {
    return style.some((entry) => styleHas(entry, key, value));
  }
  if (typeof style === 'object') {
    return (style as Record<string, unknown>)[key] === value;
  }
  return false;
}

function dayHeaderRow(tree: renderer.ReactTestRenderer) {
  return tree.root.find(
    (n) =>
      styleHas(n.props?.style, 'flexDirection', 'row') &&
      styleHas(n.props?.style, 'gap', 0),
  );
}

describe('LedgerDaySectionHeader', () => {
  const totals = {
    ...emptyLedgerPeriodTotals(),
    netMinor: -5_000,
    netCount: 2,
  };

  it('keeps date pill, bridge, and Net row as siblings (no nested Net column)', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <LedgerDaySectionHeader
          title="29-Aug-2026 · Sat"
          totals={totals}
          currencySymbol="₹"
          amountDisplayFormat="integer"
        />,
      );
    });
    const row = dayHeaderRow(tree!);
    expect(row.props.children).toHaveLength(3);
    expect(tree!.root.findAllByType(LedgerPeriodTotalsRow)).toHaveLength(1);
  });

  it('still keeps Net as a direct sibling when day cashback is set', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <LedgerDaySectionHeader
          title="29-Aug-2026 · Sat"
          totals={totals}
          currencySymbol="₹"
          amountDisplayFormat="integer"
          cashbackMinor={500}
        />,
      );
    });
    const row = dayHeaderRow(tree!);
    expect(row.props.children).toHaveLength(3);
    expect(tree!.root.findByType(LedgerPeriodTotalsRow).props.caption).toBeUndefined();
    const labels = tree!.root
      .findAllByType(Text)
      .map((node) => node.props.children)
      .filter((child): child is string => typeof child === 'string');
    expect(labels).toContain('CB +₹5.00');
    expect(row.findAllByType(Text).map((n) => n.props.children)).not.toContain(
      'CB +₹5.00',
    );
  });
});
