/**
 * Period-flow labels: transfer is Trf; Search scroll order is Net then Trf.
 */

import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { emptyLedgerPeriodTotals } from '@/domain/money';
import { LedgerPeriodTotalsRow } from '@/ui/components/LedgerPeriodTotalsRow';

function collectText(node: renderer.ReactTestInstance): string[] {
  const texts: string[] = [];
  if (typeof node.props?.children === 'string') {
    texts.push(node.props.children);
  }
  for (const child of node.children) {
    if (typeof child === 'string') {
      texts.push(child);
    } else if (typeof child === 'object' && child) {
      texts.push(...collectText(child as renderer.ReactTestInstance));
    }
  }
  return texts;
}

describe('LedgerPeriodTotalsRow', () => {
  const totals = {
    ...emptyLedgerPeriodTotals(),
    expenseMinor: -1_00_000_00,
    expenseCount: 2,
    incomeMinor: 50_000_00,
    incomeCount: 1,
    netMinor: 40_000_00,
    netCount: 4,
    transferMinor: 12_000_00,
    transferCount: 1,
  };

  it('grid transfer label is Trf, never Xfer', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <LedgerPeriodTotalsRow
          totals={totals}
          currencySymbol="₹"
          amountDisplayFormat="indian"
        />,
      );
    });
    const labels = collectText(tree!.root);
    expect(labels).toContain('Trf');
    expect(labels.join(' ')).not.toMatch(/Xfer/i);
  });

  it('scroll density paints Exp Inv Inc NET Trf with Settings grouping', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <LedgerPeriodTotalsRow
          totals={totals}
          currencySymbol="₹"
          amountDisplayFormat="indian"
          density="scroll"
        />,
      );
    });
    const spoken = tree!.root.find(
      (n) =>
        typeof n.props.accessibilityLabel === 'string' &&
        String(n.props.accessibilityLabel).startsWith('Exp '),
    ).props.accessibilityLabel as string;
    const order = spoken.split(', ').map((part) => part.split(' ')[0]);
    expect(order).toEqual(['Exp', 'Inv', 'Inc', 'NET', 'Trf']);
    expect(spoken).toMatch(/NET \(Exp\+Inv\+Inc\)/);
    expect(spoken).toMatch(/1,00,000/);
    expect(spoken).not.toMatch(/Xfer/i);
  });

  it('inline density is Net only (day CB is not inside this wrap)', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <LedgerPeriodTotalsRow
          totals={totals}
          currencySymbol="₹"
          amountDisplayFormat="integer"
          density="inline"
        />,
      );
    });
    const labels = collectText(tree!.root);
    expect(labels.some((t) => t.includes('Net'))).toBe(true);
    expect(labels.join(' ')).not.toMatch(/CB /);
  });
});

