import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { colors } from '@/ui/theme/tokens';

import { BudgetPill } from '../ui/BudgetPill';

describe('BudgetPill', () => {
  it('Linked grain is a static well without a tap target', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<BudgetPill label="Year" />);
    });
    expect(
      tree!.root.findAll(
        (node) => node.props.accessibilityRole === 'button',
      ),
    ).toHaveLength(0);
    const well = tree!.root.findByProps({ accessibilityLabel: 'Year' });
    expect(well.props.style).toEqual(
      expect.objectContaining({
        alignSelf: 'center',
        borderColor: colors.primary,
        backgroundColor: colors.primarySoft,
      }),
    );
    expect(JSON.stringify(well.props.style)).not.toContain('"minHeight":34');
    expect(tree!.root.findByProps({ children: 'Year' })).toBeTruthy();
  });
});
