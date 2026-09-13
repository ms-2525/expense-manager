/**
 * SMS Helper reset (↻) opens a WarningDialog preview with the same chip
 * wells as the field — counts + names for removed / added back.
 * Reset must not apply until confirmed.
 */

import React from 'react';
import { Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';

jest.mock('@/ui/components/CenteredOverlay', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    CenteredOverlay: ({
      children,
      footer,
    }: {
      children: React.ReactNode;
      footer?: React.ReactNode;
    }) => (
      <View>
        {children}
        {footer}
      </View>
    ),
  };
});

import { SmsSectionResetButton, SmsKeywordChip } from '../SmsKeywordChips';
import { SmsKeywordResetConfirmDialog } from '../SmsKeywordResetConfirmDialog';
import { SmsKeywordSection } from '../SmsKeywordSection';
import {
  smsKeywordResetCopyForClear,
  smsKeywordResetCopyForRestore,
} from '../smsKeywordResetCopy';

describe('SmsKeywordSection reset confirm', () => {
  it('opens the preview on reset and applies defaults only on confirm', async () => {
    const onChange = jest.fn();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <SmsKeywordSection
          title="Expense keywords"
          detail="detail"
          keywords={['custom1', 'debited']}
          defaultKeywords={['debited', 'credited']}
          variant="expense"
          onChange={onChange}
        />,
      );
    });

    // No immediate write — both dialogs start closed (reset first, remove second).
    const dialogs = tree!.root.findAllByType(SmsKeywordResetConfirmDialog);
    expect(dialogs).toHaveLength(2);
    expect(dialogs[0].props.visible).toBe(false);
    expect(dialogs[1].props.visible).toBe(false);
    expect(onChange).not.toHaveBeenCalled();

    act(() => {
      tree!.root.findByType(SmsSectionResetButton).props.onPress();
    });

    const dialog = tree!.root.findAllByType(SmsKeywordResetConfirmDialog)[0];
    expect(dialog.props.visible).toBe(true);
    expect(dialog.props.toRemove).toEqual(['custom1']);
    expect(dialog.props.toAdd).toEqual(['credited']);

    await act(async () => {
      await dialog.props.onConfirm();
    });
    expect(onChange).toHaveBeenCalledWith(['debited', 'credited']);
  });

  it('cancel keeps the current list', () => {
    const onChange = jest.fn();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <SmsKeywordSection
          title="Expense keywords"
          detail="detail"
          keywords={['custom1']}
          defaultKeywords={['debited']}
          variant="expense"
          onChange={onChange}
        />,
      );
    });
    act(() => {
      tree!.root.findByType(SmsSectionResetButton).props.onPress();
    });
    act(() => {
      tree!.root.findAllByType(SmsKeywordResetConfirmDialog)[0].props.onCancel();
    });
    expect(onChange).not.toHaveBeenCalled();
    expect(
      tree!.root.findAllByType(SmsKeywordResetConfirmDialog)[0].props.visible,
    ).toBe(false);
  });
});

describe('SmsKeywordSection single-pill remove confirm', () => {
  function renderSection(onChange: jest.Mock) {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <SmsKeywordSection
          title="Expense keywords"
          detail="detail"
          keywords={['custom1', 'debited']}
          defaultKeywords={['debited', 'credited']}
          variant="expense"
          onChange={onChange}
        />,
      );
    });
    return tree!;
  }

  it('tapping a pill opens a preview and removes only on confirm', () => {
    const onChange = jest.fn();
    const tree = renderSection(onChange);
    // Tapping the pill must not delete immediately.
    act(() => {
      tree.root
        .findAllByType(SmsKeywordChip)
        .find((c) => c.props.label === 'custom1')!
        .props.onRemove();
    });
    expect(onChange).not.toHaveBeenCalled();
    const dialogs = tree.root.findAllByType(SmsKeywordResetConfirmDialog);
    expect(dialogs[0].props.visible).toBe(false);
    expect(dialogs[1].props.visible).toBe(true);
    expect(dialogs[1].props.toRemove).toEqual(['custom1']);
    expect(dialogs[1].props.copy.confirmLabel).toBe('Remove');

    act(() => {
      dialogs[1].props.onConfirm();
    });
    expect(onChange).toHaveBeenCalledWith(['debited']);
  });

  it('cancel keeps the pill', () => {
    const onChange = jest.fn();
    const tree = renderSection(onChange);
    act(() => {
      tree.root
        .findAllByType(SmsKeywordChip)
        .find((c) => c.props.label === 'custom1')!
        .props.onRemove();
    });
    act(() => {
      tree.root.findAllByType(SmsKeywordResetConfirmDialog)[1].props.onCancel();
    });
    expect(onChange).not.toHaveBeenCalled();
    expect(
      tree.root.findAllByType(SmsKeywordResetConfirmDialog)[1].props.visible,
    ).toBe(false);
  });
});

describe('SmsKeywordResetConfirmDialog chrome', () => {
  function textLabels(tree: renderer.ReactTestRenderer): string[] {
    return tree.root
      .findAllByType(Text)
      .map((n) => n.props.children)
      .filter((c): c is string => typeof c === 'string');
  }

  it('shows counts and the same chip labels as the field', () => {
    const copy = smsKeywordResetCopyForRestore('Expense keywords', 1, 1);
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <SmsKeywordResetConfirmDialog
          visible
          copy={copy}
          variant="expense"
          toRemove={['custom1']}
          toAdd={['credited']}
          onCancel={() => {}}
          onConfirm={() => {}}
        />,
      );
    });
    expect(textLabels(tree!)).toContain('Will be removed · 1');
    expect(textLabels(tree!)).toContain('Will be added back · 1');
    expect(textLabels(tree!)).toContain('custom1');
    expect(textLabels(tree!)).toContain('credited');
  });

  it('clear mode shows only the removed group', () => {
    const copy = smsKeywordResetCopyForClear('HDFC', 2);
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <SmsKeywordResetConfirmDialog
          visible
          copy={copy}
          variant="neutral"
          toRemove={['hdfc', 'savings']}
          toAdd={[]}
          onCancel={() => {}}
          onConfirm={() => {}}
        />,
      );
    });
    expect(textLabels(tree!)).toContain('Will be removed · 2');
    expect(textLabels(tree!)).not.toContain('Will be added back · 0');
  });
});
