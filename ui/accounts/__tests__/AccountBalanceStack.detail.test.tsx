import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { Text, View } from 'react-native';

import type { AccountLedger } from '@/storage/local';

jest.mock('@/ui/components/CenteredOverlay', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    CenteredOverlay: ({
      visible,
      children,
      footer,
    }: {
      visible: boolean;
      children: React.ReactNode;
      footer?: React.ReactNode;
    }) =>
      visible ? (
        <View testID="account-balance-detail">
          {children}
          {footer}
        </View>
      ) : null,
  };
});

jest.mock('expo-router', () => ({
  useNavigation: () => ({ setOptions: () => undefined }),
  useRouter: () => ({ push: () => undefined }),
}));

jest.mock('@/ui/sms/SmsHeaderIconButton', () => ({
  SmsHeaderIconButton: () => null,
}));

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

import { AccountBalanceStack } from '../accountLedgerChrome';

function textOf(node: renderer.ReactTestInstance): string {
  const children = node.props.children;
  if (typeof children === 'string' || typeof children === 'number') {
    return String(children);
  }
  if (Array.isArray(children)) {
    return children
      .filter((part) => typeof part === 'string' || typeof part === 'number')
      .join('');
  }
  return '';
}

function allText(tree: renderer.ReactTestRenderer): string {
  return tree.root.findAllByType(Text).map(textOf).join('\n');
}

function ledger(partial: {
  isCreditCard: boolean;
  creditLimitMinor?: number | null;
  minimumBalanceMinor?: number | null;
  billingCycleDay?: number | null;
  paymentDueDay?: number | null;
  name?: string;
}): AccountLedger {
  return {
    account: {
      name: partial.name ?? 'HDFC',
      isCreditCard: partial.isCreditCard,
      type: partial.isCreditCard ? 'Credit card' : 'Bank',
      icon: null,
      creditLimitMinor: partial.creditLimitMinor ?? null,
      minimumBalanceMinor: partial.minimumBalanceMinor ?? null,
      billingCycleDay: partial.billingCycleDay ?? null,
      paymentDueDay: partial.paymentDueDay ?? null,
    },
    lines: [],
    currentBalanceMinor: 0,
    openingBalanceMinor: 0,
  } as unknown as AccountLedger;
}

function renderStack(
  accountLedger: AccountLedger,
  headerMinor: number,
) {
  let tree: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <AccountBalanceStack
        ledger={accountLedger}
        headerBalance={{ text: 'bal', minor: headerMinor }}
        lastTxnDateLabel="12 Oct"
        currencySymbol="₹"
        amountDisplayFormat="western"
        dateDisplayFormat="DD-MM-YYYY"
      />,
    );
  });
  return tree!;
}

function press(tree: renderer.ReactTestRenderer, testID: string) {
  const node = tree.root.findByProps({ testID });
  act(() => {
    node.props.onPress();
  });
}

describe('AccountBalanceStack balance popup', () => {
  it('stays closed until Remaining limit is tapped', () => {
    const tree = renderStack(
      ledger({
        isCreditCard: true,
        creditLimitMinor: 5_000_000,
        billingCycleDay: 15,
        paymentDueDay: 20,
      }),
      -1_200_000,
    );
    expect(tree.root.findAllByProps({ testID: 'account-balance-detail' })).toHaveLength(0);
    expect(
      tree.root.findAllByProps({ testID: 'account-remaining-limit' }).length,
    ).toBeGreaterThan(0);
  });

  it('a credit card popup shows the card fields and Close hides it', () => {
    const tree = renderStack(
      ledger({
        isCreditCard: true,
        name: 'HDFC Regalia',
        creditLimitMinor: 5_000_000,
        billingCycleDay: 15,
        paymentDueDay: 20,
        minimumBalanceMinor: 250_000,
      }),
      -1_200_000,
    );
    press(tree, 'account-remaining-limit');
    const shown = allText(tree);
    expect(shown).toContain('HDFC Regalia');
    expect(shown).toContain('Current balance');
    expect(shown).toContain('-₹12,000.00');
    expect(shown).toContain('Remaining limit');
    expect(shown).toContain('₹38,000.00');
    expect(shown).toContain('Credit limit');
    expect(shown).toContain('₹50,000.00');
    expect(shown).toContain('Billing cycle day');
    expect(shown).toContain('15');
    expect(shown).toContain('Statement period:');
    expect(shown).toContain('Payment grace period');
    expect(shown).toContain('20');
    expect(shown).toContain('Due 20 days after statement');
    expect(shown).not.toContain('Minimum balance');

    const close = tree.root
      .findAllByType(Text)
      .find((node) => textOf(node) === 'Close');
    let pressable: renderer.ReactTestInstance | null = close?.parent ?? null;
    while (pressable && typeof pressable.props.onPress !== 'function') {
      pressable = pressable.parent;
    }
    act(() => {
      pressable?.props.onPress();
    });
    expect(tree.root.findAllByProps({ testID: 'account-balance-detail' })).toHaveLength(0);
  });

  it('another account popup shows only balance, remaining, and minimum', () => {
    const tree = renderStack(
      ledger({
        isCreditCard: false,
        name: 'Salary',
        minimumBalanceMinor: 250_000,
        creditLimitMinor: 5_000_000,
        billingCycleDay: 15,
        paymentDueDay: 20,
      }),
      100_000,
    );
    press(tree, 'account-remaining-limit');
    const shown = allText(tree);
    expect(shown).toContain('Current balance');
    expect(shown).toContain('Remaining limit');
    expect(shown).toContain('₹0.00');
    expect(shown).toContain('₹1,500.00 short');
    expect(shown).toContain('Minimum balance');
    expect(shown).toContain('₹2,500.00');
    expect(shown).not.toContain('Credit limit');
    expect(shown).not.toContain('Billing cycle day');
    expect(shown).not.toContain('Payment grace period');
  });

  it('hides the line when a card has no credit limit', () => {
    const tree = renderStack(
      ledger({ isCreditCard: true, creditLimitMinor: null }),
      -1_200_000,
    );
    expect(tree.root.findAllByProps({ testID: 'account-remaining-limit' })).toHaveLength(0);
    expect(allText(tree)).not.toContain('Remaining limit');
  });

  it('hides the line when another account has no minimum balance', () => {
    const tree = renderStack(
      ledger({ isCreditCard: false, minimumBalanceMinor: null }),
      500_000,
    );
    expect(tree.root.findAllByProps({ testID: 'account-remaining-limit' })).toHaveLength(0);
  });
});
