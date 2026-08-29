import React from 'react';
import { Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import {
  LedgerTxnDivider,
  LedgerTxnRows,
} from '@/ui/components/LedgerDaySectionList';

describe('LedgerTxnRows', () => {
  it('puts a divider between cards, not before the first or after the last', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <LedgerTxnRows
          items={['a', 'b', 'c']}
          keyExtractor={(item) => item}
          renderItem={(item) => <Text>{item}</Text>}
        />,
      );
    });
    expect(tree!.root.findAllByType(LedgerTxnDivider)).toHaveLength(2);
  });

  it('renders no divider for a single card', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <LedgerTxnRows
          items={['only']}
          keyExtractor={(item) => item}
          renderItem={(item) => <Text>{item}</Text>}
        />,
      );
    });
    expect(tree!.root.findAllByType(LedgerTxnDivider)).toHaveLength(0);
  });
});
