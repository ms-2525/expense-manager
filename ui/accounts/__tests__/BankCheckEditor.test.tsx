import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { StyleSheet, Text } from 'react-native';

import { bankCheckEditorModel } from '@/domain/bankCheck';
import { minorToAmountInput } from '@/domain/money';
import { Button } from '@/ui/components/Button';
import { stockBalanceAmountDisplay } from '@/ui/presentation';
import { colors } from '@/ui/theme/tokens';

import { BankCheckDeleteConfirm, BankCheckEditor } from '../BankCheckEditor';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
}));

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
        <View>
          {children}
          {footer}
        </View>
      ) : null,
  };
});

jest.mock('@/ui/components/DateField', () => {
  const React = require('react');
  const { Text } = require('react-native');
  return {
    DateField: ({ valueIso, minimumDate }: { valueIso: string; minimumDate?: Date }) => (
      <Text>{`date:${valueIso}:${minimumDate ? 'limited' : 'open'}`}</Text>
    ),
  };
});

jest.mock('@/ui/components/AmountField', () => {
  const React = require('react');
  const { Text } = require('react-native');
  return {
    AmountField: ({
      value,
      valueColor,
      signed,
    }: {
      value: string;
      valueColor?: string;
      signed?: boolean;
    }) => (
      <Text style={{ color: valueColor }}>
        {`amount:${signed ? 'signed:' : ''}${value}`}
      </Text>
    ),
  };
});

function button(tree: renderer.ReactTestRenderer, label: string) {
  return tree.root.findAllByType(Button).find((node) => node.props.label === label);
}

const opening = '2026-08-01';

function modelFor(partial: Partial<Parameters<typeof bankCheckEditorModel>[0]>) {
  return bankCheckEditorModel({
    checkDate: '2026-08-15',
    openingAsOfDate: opening,
    amountText: '500.00',
    savedAmountMinor: null,
    appBalanceMinor: 50_000,
    currencySymbol: '₹',
    dateDisplayFormat: 'DD-MM-YYYY',
    amountDisplayFormat: 'indian',
    ...partial,
  });
}

describe('Bank check editor', () => {
  it('pre-fills the saved amount and can delete', () => {
    const saved = minorToAmountInput(150_000, 'indian');
    const onDelete = jest.fn();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <BankCheckEditor
          visible
          editing
          dateIso="2026-08-15"
          amountText={saved}
          openingAsOfDate={opening}
          dateDisplayFormat="DD-MM-YYYY"
          amountDisplayFormat="indian"
          currencySymbol="₹"
          appBalanceMinor={150_000}
          model={modelFor({ savedAmountMinor: 150_000, amountText: saved })}
          saving={false}
          error={null}
          onChangeDate={() => undefined}
          onChangeAmount={() => undefined}
          onCancel={() => undefined}
          onSave={async () => undefined}
          onDelete={onDelete}
        />,
      );
    });
    const body = tree!.root.findAllByType(Text).map((node) => String(node.props.children)).join('\n');
    expect(body).toContain(`amount:signed:${saved}`);
    const bankField = tree!.root
      .findAllByType(Text)
      .find((node) => String(node.props.children) === `amount:signed:${saved}`);
    expect(StyleSheet.flatten(bankField?.props.style).color).toBe(
      stockBalanceAmountDisplay(150_000, '₹', 'indian').color,
    );
    const figure = stockBalanceAmountDisplay(150_000, '₹', 'indian');
    const amountNode = tree!.root
      .findAllByType(Text)
      .find((node) => String(node.props.children) === figure.text);
    expect(StyleSheet.flatten(amountNode?.props.style).color).toBe(figure.color);
    const lines = tree!.root.findAllByType(Text).filter((node) => {
      const align = StyleSheet.flatten(node.props.style)?.textAlign;
      return align === 'center';
    });
    const lineText = lines.map((node) => String(node.props.children));
    expect(lineText.some((line) => line.startsWith('This day already has a figure of'))).toBe(true);
    expect(lineText).toContain('Save updates it.');
    button(tree!, 'Delete')!.props.onPress();
    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  it('disables save before the opening date', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <BankCheckEditor
          visible
          editing={false}
          dateIso="2026-07-31"
          amountText="10.00"
          openingAsOfDate={opening}
          dateDisplayFormat="DD-MM-YYYY"
          amountDisplayFormat="indian"
          currencySymbol="₹"
          appBalanceMinor={null}
          model={modelFor({
            checkDate: '2026-07-31',
            amountText: '10.00',
          })}
          saving={false}
          error={null}
          onChangeDate={() => undefined}
          onChangeAmount={() => undefined}
          onCancel={() => undefined}
          onSave={async () => undefined}
        />,
      );
    });
    expect(button(tree!, 'Save')!.props.disabled).toBe(true);
    expect(button(tree!, 'Delete')).toBeUndefined();
    const body = tree!.root.findAllByType(Text).map((node) => String(node.props.children)).join('\n');
    expect(body).toContain('This account starts on 01-08-2026.');
  });

  it('centers Reconciled while the amount matches', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <BankCheckEditor
          visible
          editing={false}
          dateIso="2026-08-15"
          amountText="500.00"
          openingAsOfDate={opening}
          dateDisplayFormat="DD-MM-YYYY"
          amountDisplayFormat="indian"
          currencySymbol="₹"
          appBalanceMinor={50_000}
          model={modelFor({ amountText: '500.00', appBalanceMinor: 50_000 })}
          saving={false}
          error={null}
          onChangeDate={() => undefined}
          onChangeAmount={() => undefined}
          onCancel={() => undefined}
          onSave={async () => undefined}
        />,
      );
    });
    const preview = tree!.root.findAllByType(Text).find((node) => node.props.children === 'Reconciled');
    expect(StyleSheet.flatten(preview?.props.style).textAlign).toBe('center');
    expect(button(tree!, 'Save')!.props.disabled).toBe(false);
  });

  it.each([
    [50_000, colors.moneyPositive],
    [-50_000, colors.moneyNegative],
  ] as const)(
    'shows the app figure for this date under the bank amount (%s)',
    (appBalanceMinor, color) => {
      const shown = stockBalanceAmountDisplay(appBalanceMinor, '₹', 'indian');
      let tree: renderer.ReactTestRenderer;
      act(() => {
        tree = renderer.create(
          <BankCheckEditor
            visible
            editing={false}
            dateIso="2026-08-15"
            amountText=""
            openingAsOfDate={opening}
            dateDisplayFormat="DD-MM-YYYY"
            amountDisplayFormat="indian"
            currencySymbol="₹"
            appBalanceMinor={appBalanceMinor}
            model={modelFor({ amountText: '', appBalanceMinor })}
            saving={false}
            error={null}
            onChangeDate={() => undefined}
            onChangeAmount={() => undefined}
            onCancel={() => undefined}
            onSave={async () => undefined}
          />,
        );
      });
      const texts = tree!.root.findAllByType(Text).map((node) => String(node.props.children));
      const body = texts.join('\n');
      expect(body.indexOf('amount:')).toBeLessThan(body.indexOf(shown.text));
      const app = tree!.root.findAllByType(Text).find((node) => node.props.children === shown.text);
      expect(StyleSheet.flatten(app?.props.style).color).toBe(color);
    },
  );

  it('does not show another amount while this date is still loading', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <BankCheckEditor
          visible
          editing={false}
          dateIso="2026-08-15"
          amountText=""
          openingAsOfDate={opening}
          dateDisplayFormat="DD-MM-YYYY"
          amountDisplayFormat="indian"
          currencySymbol="₹"
          appBalanceMinor={null}
          model={modelFor({ amountText: '', appBalanceMinor: null })}
          saving={false}
          error={null}
          onChangeDate={() => undefined}
          onChangeAmount={() => undefined}
          onCancel={() => undefined}
          onSave={async () => undefined}
        />,
      );
    });
    const body = tree!.root.findAllByType(Text).map((node) => String(node.props.children)).join('\n');
    expect(body).toContain('—');
    expect(body).not.toContain('₹');
  });
});

describe('Bank check delete confirm', () => {
  it('asks before deleting', () => {
    const onConfirm = jest.fn(async () => undefined);
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <BankCheckDeleteConfirm
          visible
          onCancel={() => undefined}
          onConfirm={onConfirm}
        />,
      );
    });
    const body = tree!.root.findAllByType(Text).map((node) => String(node.props.children)).join('\n');
    expect(body).toContain('Delete this bank check?');
    button(tree!, 'Delete')!.props.onPress();
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});
