/**
 * Apply to existing on the editor sheet: hidden at 0, invalid field blocks the
 * warning, warning copy carries the typed value + count, Keep editing leaves
 * the sheet open, and Update N writes the parsed paise.
 */

import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { Button } from '@/ui/components/Button';
import { WarningDialog } from '@/ui/components/WarningDialog';
import type { Account } from '@/storage/local';

import { RewardConversionEditorSheet } from '../ui/RewardConversionEditorSheet';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

// The real gate is a 480ms timer; the mocked field does not need it, and a
// pending timer would land after teardown.
jest.mock('@/ui/components/overlaySheetReady', () => ({
  useOverlayFieldReady: () => true,
}));

jest.mock('@/ui/components/CenteredOverlay', () => {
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
        <View testID="overlay">
          {children}
          {footer}
        </View>
      ) : null,
  };
});

jest.mock('@/ui/components/OverlayAutofocusField', () => {
  const { Text, TextInput, View } = require('react-native');
  return {
    OverlayAutofocusField: ({
      value,
      onChangeText,
      error,
    }: {
      value: string;
      onChangeText: (next: string) => void;
      error?: string | null;
    }) => (
      <View>
        <TextInput
          testID="reward-value-input"
          value={value}
          onChangeText={onChangeText}
        />
        {error ? <Text testID="reward-value-error">{error}</Text> : null}
      </View>
    ),
  };
});

const account = {
  id: 'card-1',
  name: 'HDFC Card',
  rewardPointValuePaise: 100,
} as Account;

function renderSheet(
  props: Partial<React.ComponentProps<typeof RewardConversionEditorSheet>> = {},
) {
  let tree: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <RewardConversionEditorSheet
        visible
        account={account}
        saving={false}
        applying={false}
        applyCount={12}
        currencySymbol="₹"
        amountFormat="indian"
        onDismiss={() => {}}
        onSave={() => {}}
        onApply={() => {}}
        {...props}
      />,
    );
  });
  return tree!;
}

function applyButton(tree: renderer.ReactTestRenderer) {
  return tree.root
    .findAllByType(Button)
    .find((button) => String(button.props.label).startsWith('Apply to'));
}

describe('RewardConversionEditorSheet apply to existing', () => {
  it('hides Apply at N = 0 and while the count is unknown', () => {
    expect(applyButton(renderSheet({ applyCount: 0 }))).toBeUndefined();
    expect(applyButton(renderSheet({ applyCount: null }))).toBeUndefined();
  });

  it('labels Apply with the count', () => {
    expect(applyButton(renderSheet({ applyCount: 12 }))!.props.label).toBe(
      'Apply to existing cashback (12)',
    );
  });

  it('invalid field shows the field error and does not open the warning', () => {
    const tree = renderSheet();
    act(() => {
      tree.root.findByProps({ testID: 'reward-value-input' }).props.onChangeText(
        '0',
      );
    });
    act(() => {
      applyButton(tree)!.props.onPress();
    });

    expect(tree.root.findByProps({ testID: 'reward-value-error' })).toBeTruthy();
    expect(tree.root.findAllByType(WarningDialog)).toHaveLength(0);
  });

  it('warns with the typed value and count; Keep editing keeps the sheet', () => {
    const onApply = jest.fn();
    const tree = renderSheet({ onApply });
    act(() => {
      tree.root.findByProps({ testID: 'reward-value-input' }).props.onChangeText(
        '0.50',
      );
    });
    act(() => {
      applyButton(tree)!.props.onPress();
    });

    const warning = tree.root.findByType(WarningDialog);
    expect(warning.props.message).toContain(
      '12 transactions on HDFC Card will be updated to 1 pt = ₹0.50',
    );
    expect(warning.props.confirmLabel).toBe('Update 12');
    expect(warning.props.cancelLabel).toBe('Keep editing');

    act(() => {
      warning.props.onCancel();
    });
    expect(tree.root.findAllByType(WarningDialog)).toHaveLength(0);
    expect(tree.root.findByProps({ testID: 'reward-value-input' })).toBeTruthy();
    expect(onApply).not.toHaveBeenCalled();
  });

  it('Update N confirms the parsed field value (not the saved account value)', async () => {
    const onApply = jest.fn();
    const tree = renderSheet({ onApply });
    act(() => {
      tree.root.findByProps({ testID: 'reward-value-input' }).props.onChangeText(
        '0.50',
      );
    });
    act(() => {
      applyButton(tree)!.props.onPress();
    });

    await act(async () => {
      await tree.root.findByType(WarningDialog).props.onConfirm();
    });
    expect(onApply).toHaveBeenCalledTimes(1);
    expect(onApply).toHaveBeenCalledWith(50);
  });
});
