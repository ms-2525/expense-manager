import React from 'react';
import { StyleSheet, Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { CashbackSuggestPills } from '../CashbackSuggestPills';

function textNodes(root: renderer.ReactTestInstance): string[] {
  return root
    .findAllByType(Text)
    .map((node) => node.props.children)
    .filter((child): child is string => typeof child === 'string');
}

describe('CashbackSuggestPills', () => {
  it('renders nothing when there are no pills', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <CashbackSuggestPills pills={[]} onPick={() => undefined} />,
      );
    });
    expect(tree!.toJSON()).toBeNull();
  });

  it('shows 5% (~70%) as two type sizes and tap sends that %', () => {
    const onPick = jest.fn();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <CashbackSuggestPills
          pills={[
            { percentBp: 500, usageSharePct: 70 },
            { percentBp: 100, usageSharePct: 20 },
          ]}
          onPick={onPick}
        />,
      );
    });
    const labels = textNodes(tree!.root);
    expect(labels).toEqual(
      expect.arrayContaining(['5%', '(~70%)', '1%', '(~20%)']),
    );
    const five = tree!.root.findAllByType(Text).find((node) => {
      return node.props.children === '5%';
    });
    const usage = tree!.root.findAllByType(Text).find((node) => {
      return node.props.children === '(~70%)';
    });
    expect(five).toBeTruthy();
    expect(usage).toBeTruthy();
    expect(five!.props.style).not.toEqual(usage!.props.style);
    const rateStyle = StyleSheet.flatten(five!.props.style);
    const usageStyle = StyleSheet.flatten(usage!.props.style);
    expect(usageStyle.fontSize).toBeLessThan(rateStyle.fontSize ?? 0);

    const hit = tree!.root.findAll(
      (node) =>
        node.props.accessibilityLabel === 'Use cashback 5% (~70%)' &&
        typeof node.props.onPress === 'function',
    );
    expect(hit.length).toBeGreaterThan(0);
    act(() => {
      hit[0]!.props.onPress();
    });
    expect(onPick).toHaveBeenCalledWith(500);
  });
});
