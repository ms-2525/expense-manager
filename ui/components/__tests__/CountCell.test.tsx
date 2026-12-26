import React from 'react';
import { StyleSheet, Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { CountCell } from '@/ui/components/CountCell';
import { colors } from '@/ui/theme/tokens';

function renderCount(
  props: Partial<React.ComponentProps<typeof CountCell>> = {},
) {
  let tree: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <CountCell
        n={123456}
        label="Exp"
        tone="exp"
        amountDisplayFormat="indian"
        {...props}
      />,
    );
  });
  return tree!;
}

function numberText(tree: renderer.ReactTestRenderer, value: string) {
  return tree.root
    .findAllByType(Text)
    .find((node) => node.props.children === value);
}

describe('CountCell', () => {
  it('groups counts by Settings format and keeps them on one shrinking line', () => {
    const indian = renderCount();
    const indianText = numberText(indian, '1,23,456');
    expect(indianText).toBeTruthy();
    expect(indianText!.props.numberOfLines).toBe(1);
    expect(indianText!.props.adjustsFontSizeToFit).toBe(true);
    expect(indianText!.props.minimumFontScale).toBeLessThanOrEqual(0.7);
    expect(StyleSheet.flatten(indianText!.props.style)).toMatchObject({
      color: colors.moneyNegative,
      alignSelf: 'stretch',
      textAlign: 'center',
    });

    const western = renderCount({
      n: 10589,
      amountDisplayFormat: 'western',
    });
    expect(numberText(western, '10,589')).toBeTruthy();
  });

  it('supports the investment tone', () => {
    const tree = renderCount({ tone: 'inv', n: 50000 });
    const text = numberText(tree, '50,000');
    expect(StyleSheet.flatten(text!.props.style).color).toBe(
      colors.accentOrange,
    );
  });
});
