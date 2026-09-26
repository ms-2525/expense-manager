import React from 'react';
import { Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { formatSignedMoneyMinor } from '@/domain/money';
import { colors } from '@/ui/theme/tokens';

import { AmountField } from '../AmountField';

jest.mock('../AmountCalculator', () => ({
  AmountCalculator: () => null,
}));

function textOf(tree: renderer.ReactTestRenderer): string[] {
  return tree.root.findAllByType(Text).map((node) => String(node.props.children));
}

describe('AmountField signed display', () => {
  it.each([
    [50000, colors.moneyPositive],
    [-50000, colors.moneyNegative],
  ] as const)('shows the balance sign for %s', (minor, color) => {
    const signed = formatSignedMoneyMinor(minor, '₹', 'indian');
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <AmountField
          label="Bank amount"
          value={minor === 50000 ? '500.00' : '-500.00'}
          amountDisplayFormat="indian"
          currencySymbol="₹"
          signed
          valueColor={color}
          onChangeValue={() => undefined}
        />,
      );
    });
    const texts = textOf(tree!);
    expect(texts).toContain(signed.text);
    expect(texts.filter((line) => line === '₹')).toHaveLength(0);
    const amount = tree!.root
      .findAllByType(Text)
      .find((node) => node.props.children === signed.text);
    const flat = Array.isArray(amount?.props.style)
      ? Object.assign({}, ...amount!.props.style.filter(Boolean))
      : amount?.props.style;
    expect(flat?.color).toBe(color);
  });

  it('leaves an empty bank amount unsigned', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <AmountField
          label="Bank amount"
          value=""
          amountDisplayFormat="indian"
          currencySymbol="₹"
          signed
          onChangeValue={() => undefined}
        />,
      );
    });
    const texts = textOf(tree!);
    expect(texts).toContain('₹');
    expect(texts).toContain('0.00');
    expect(texts.join(' ')).not.toContain('+');
  });
});
