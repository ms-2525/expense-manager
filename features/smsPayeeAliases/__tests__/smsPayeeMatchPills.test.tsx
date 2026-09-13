import React from 'react';
import { Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { SmsPayeeMatchPills } from '../ui/SmsPayeeMatchPills';

function labels(root: renderer.ReactTestInstance): string[] {
  return root
    .findAllByType(Text)
    .map((node) => node.props.children)
    .filter((child): child is string => typeof child === 'string');
}

describe('SmsPayeeMatchPills', () => {
  it('renders nothing for fewer than two hits', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <SmsPayeeMatchPills hits={[]} onPick={() => undefined} />,
      );
    });
    expect(tree!.toJSON()).toBeNull();

    act(() => {
      tree = renderer.create(
        <SmsPayeeMatchPills
          hits={[{ payeeId: 'p-amz', name: 'Amazon' }]}
          onPick={() => undefined}
        />,
      );
    });
    expect(tree!.toJSON()).toBeNull();
  });

  it('renders tappable payee names for 2+ hits', () => {
    const onPick = jest.fn();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <SmsPayeeMatchPills
          hits={[
            { payeeId: 'p-amz', name: 'Amazon' },
            { payeeId: 'p-hdfc', name: 'HDFC' },
          ]}
          onPick={onPick}
        />,
      );
    });
    expect(labels(tree!.root)).toEqual(
      expect.arrayContaining(['Amazon', 'HDFC']),
    );

    const hdfc = tree!.root.findAll(
      (node) =>
        node.props.accessibilityLabel === 'Use payee HDFC' &&
        typeof node.props.onPress === 'function',
    );
    expect(hdfc.length).toBeGreaterThan(0);
    act(() => {
      hdfc[0]!.props.onPress();
    });
    expect(onPick).toHaveBeenCalledWith('p-hdfc');
  });
});
