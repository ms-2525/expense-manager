import React from 'react';
import renderer, { act } from 'react-test-renderer';

import type { HubWarningKind } from '@/domain/creditCardStatus';
import { CreditCardBadge } from '@/ui/components/CreditCardBadge';
import { colors } from '@/ui/theme/tokens';

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

type IconProps = { name: string; color: string };

function renderIcon(warning: HubWarningKind | null): IconProps {
  let tree: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <CreditCardBadge warning={warning} onPress={() => undefined} />,
    );
  });
  return tree!.root.findByType('Ionicons' as never).props as IconProps;
}

describe('CreditCardBadge warning', () => {
  it('shows the blue card icon when ok', () => {
    expect(renderIcon(null)).toMatchObject({
      name: 'card-outline',
      color: colors.primaryInk,
    });
  });

  it('shows the orange warning when due soon', () => {
    expect(renderIcon('due_soon')).toMatchObject({
      name: 'warning',
      color: colors.accentOrange,
    });
  });

  it('shows the red warning when overdue', () => {
    expect(renderIcon('overdue')).toMatchObject({
      name: 'warning',
      color: colors.moneyNegative,
    });
  });
});
