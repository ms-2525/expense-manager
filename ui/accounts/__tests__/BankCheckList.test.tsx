import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { Text, View } from 'react-native';

import { stockBalanceAmountDisplay } from '@/ui/presentation';
import { colors, moneyFlow } from '@/ui/theme/tokens';

import { BankCheckList, type BankCheckListDay } from '../BankCheckList';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

jest.mock('@/ui/motion', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    MotionView: ({ children }: { children: React.ReactNode }) => (
      <View>{children}</View>
    ),
    SwapFadeView: ({ children }: { children: React.ReactNode }) => (
      <View>{children}</View>
    ),
  };
});

function textOf(node: renderer.ReactTestInstance): string {
  const children = node.props.children;
  if (typeof children === 'string' || typeof children === 'number') {
    return String(children);
  }
  if (Array.isArray(children)) {
    return children.filter((part) => typeof part === 'string').join('');
  }
  return '';
}

function allText(tree: renderer.ReactTestRenderer): string {
  return tree.root
    .findAllByType(Text)
    .map(textOf)
    .join('\n');
}

function renderList(
  days: BankCheckListDay[],
  extra?: Partial<React.ComponentProps<typeof BankCheckList>>,
) {
  let tree: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <BankCheckList
        loading={false}
        error={null}
        notFound={false}
        days={days}
        currencySymbol="₹"
        dateDisplayFormat="DD-MM-YYYY"
        amountDisplayFormat="indian"
        onRetry={() => undefined}
        onAdd={() => undefined}
        onBack={() => undefined}
        onOpenDay={() => undefined}
        {...extra}
      />,
    );
  });
  return tree!;
}

const gapDay: BankCheckListDay = {
  id: 'gap',
  checkDate: '2026-08-31',
  amountMinor: 4_620_000,
  appBalanceMinor: 4_800_000,
  kind: 'gap',
  statusLabel: 'App is ₹1,800.00 more',
  dateMarkKind: 'same',
  dateMarkText: 'Same date',
};

const matchDay: BankCheckListDay = {
  id: 'match',
  checkDate: '2026-09-15',
  amountMinor: 5_000_000,
  appBalanceMinor: 5_000_000,
  kind: 'match',
  statusLabel: 'Reconciled',
  dateMarkKind: 'earlier',
  dateMarkText: 'App balance is from 10-10-2026 · Sat, the last transaction',
};

describe('Bank check list', () => {
  it('shows an empty list with a way to add a day', () => {
    const onAdd = jest.fn();
    const tree = renderList([], { onAdd });
    expect(allText(tree)).toContain('No bank checks yet');
    const button = tree.root.find(
      (node) => node.props.label === 'Add bank check',
    );
    button.props.onPress();
    expect(onAdd).toHaveBeenCalledTimes(1);
  });

  it('shows a green Reconciled card and a red gap card', () => {
    const tree = renderList([matchDay, gapDay]);
    const body = allText(tree);
    expect(body).toContain('Reconciled');
    expect(body).toContain('App is ₹1,800.00 more');
    expect(body).toContain('Same date');
    expect(body).toContain(
      'App balance is from 10-10-2026 · Sat, the last transaction',
    );
    expect(body).not.toContain('Reconciled off');
    expect(body).not.toContain('Transactions up to this day');

    const bank = stockBalanceAmountDisplay(4_620_000, '₹', 'indian');
    const app = stockBalanceAmountDisplay(4_800_000, '₹', 'indian');
    expect(body).toContain(bank.text);
    expect(body).toContain(app.text);

    const washes = tree.root.findAllByType(View).map((node) => {
      const style = node.props.style;
      const flat = Array.isArray(style) ? Object.assign({}, ...style.filter(Boolean)) : style;
      return flat?.backgroundColor;
    });
    expect(washes).toContain(moneyFlow.income.screenTint);
    expect(washes).toContain(moneyFlow.expense.screenTint);
    expect(washes).toContain(colors.successA14);
    expect(washes).toContain(colors.btnWarningBg);

    const appNode = tree.root.findAllByType(Text).find((node) => textOf(node) === app.text);
    const flat = Array.isArray(appNode?.props.style)
      ? Object.assign({}, ...appNode!.props.style.filter(Boolean))
      : appNode?.props.style;
    expect(flat?.color).toBe(colors.moneyNegative);
  });

  it('keeps the last list on screen when a reload fails', () => {
    const tree = renderList([matchDay], { error: 'Could not refresh.' });
    expect(allText(tree)).toContain('Reconciled');
    expect(allText(tree)).toContain('Could not refresh.');
    expect(allText(tree)).not.toContain('Could not load bank checks');
  });

  it('shows the full error only when there is nothing to keep', () => {
    const tree = renderList([], { error: 'Offline.' });
    expect(allText(tree)).toContain('Could not load bank checks');
    expect(allText(tree)).toContain('Offline.');
    expect(allText(tree)).not.toContain('No bank checks yet');
  });
});
