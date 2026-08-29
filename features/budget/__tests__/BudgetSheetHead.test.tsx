import React from 'react';
import { Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { LeadingEmoji } from '@/ui/components/LeadingEmoji';
import { colors } from '@/ui/theme/tokens';

import { BudgetSheetHead } from '../ui/BudgetSheetHead';

const envelope = {
  fillAmountMinor: 1_500_000,
  spentMinor: 0,
  remainingMinor: 1_500_000,
  tone: 'under' as const,
  flow: 'expense' as const,
  active: true,
};

describe('BudgetSheetHead', () => {
  it('shows icon, grain pill in fill-bar paint, and left fill / Spent / Remaining', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <BudgetSheetHead
          title="Groceries"
          titleIcon="🛒"
          grainLabel="Month"
          envelope={envelope}
          currencySymbol="₹"
          amountFormat="indian"
        />,
      );
    });
    const emojis = tree!.root.findAllByType(LeadingEmoji).map((n) => n.props.emoji);
    expect(emojis).toContain('🛒');
    const texts = tree!.root.findAllByType(Text).map((n) => n.props.children);
    expect(texts).toContain('Groceries');
    expect(texts).toContain('Month');
    expect(texts).toContain('₹15,000.00');
    expect(texts).toContain('Spent ₹0.00');
    expect(texts).toContain('Remaining ₹15,000.00');
    const pill = tree!.root.findByProps({ accessibilityLabel: 'Month' });
    expect(pill.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          borderColor: colors.btnSuccessBorder,
          backgroundColor: colors.btnSuccessBg,
        }),
      ]),
    );
  });

  it('uses Over by when the envelope is overspent', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <BudgetSheetHead
          title="Groceries"
          grainLabel="Month"
          envelope={{
            ...envelope,
            spentMinor: 1_570_000,
            remainingMinor: -70_000,
            tone: 'exceeded',
          }}
          currencySymbol="₹"
          amountFormat="indian"
        />,
      );
    });
    const texts = tree!.root.findAllByType(Text).map((n) => n.props.children);
    expect(texts).toContain('Spent ₹15,700.00');
    expect(texts).toContain('Over by ₹700.00');
  });

  it('appends signed-net brackets on Spent when they differ', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <BudgetSheetHead
          title="Shopping"
          grainLabel="Month"
          envelope={{
            ...envelope,
            spentMinor: 3_041_816,
            rawNetMinor: 2_881_116,
            remainingMinor: -2_541_816,
            tone: 'exceeded',
          }}
          currencySymbol="₹"
          amountFormat="indian"
        />,
      );
    });
    const texts = tree!.root.findAllByType(Text).map((n) => n.props.children);
    expect(texts).toContain('Spent ₹30,418.16 (₹28,811.16)');
  });
});
