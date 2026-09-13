/**
 * SMS Helper add-keyword popup: Add disabled until valid, duplicates
 * rejected in any case, submit trims, draft resets on every open.
 */

import React from 'react';
import { TextInput } from 'react-native';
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

import { Button } from '@/ui/components/Button';
import { OVERLAY_NATIVE_SHOW_FALLBACK_MS } from '@/ui/components/overlaySheetReady';

import {
  SMS_KEYWORD_DUPLICATE_ERROR,
  SmsKeywordAddPopup,
} from '../SmsKeywordAddPopup';

function renderPopup(
  props: Partial<React.ComponentProps<typeof SmsKeywordAddPopup>> = {},
) {
  const onSubmit = jest.fn();
  const onDismiss = jest.fn();
  let tree: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <SmsKeywordAddPopup
        visible
        title="Add keyword"
        variant="expense"
        existing={['UPI']}
        onSubmit={onSubmit}
        onDismiss={onDismiss}
        {...props}
      />,
    );
  });
  // Let the delayed-autofocus gate mount the real field.
  act(() => {
    jest.advanceTimersByTime(OVERLAY_NATIVE_SHOW_FALLBACK_MS);
  });
  return { tree: tree!, onSubmit, onDismiss };
}

function addButton(tree: renderer.ReactTestRenderer) {
  return tree.root
    .findAllByType(Button)
    .find((b) => b.props.label === 'Add')!;
}

function typeKeyword(tree: renderer.ReactTestRenderer, text: string) {
  act(() => {
    tree.root.findByType(TextInput).props.onChangeText(text);
  });
}

describe('SmsKeywordAddPopup', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('opens with Add disabled and no error', () => {
    const { tree } = renderPopup();
    expect(addButton(tree).props.disabled).toBe(true);
    expect(
      tree.root.findAllByProps({ children: SMS_KEYWORD_DUPLICATE_ERROR }),
    ).toHaveLength(0);
  });

  it('rejects duplicates in any case, Add stays disabled', () => {
    const { tree, onSubmit } = renderPopup();
    typeKeyword(tree, 'upi');
    expect(
      tree.root.findByProps({ children: SMS_KEYWORD_DUPLICATE_ERROR }),
    ).toBeTruthy();
    expect(addButton(tree).props.disabled).toBe(true);
    act(() => {
      addButton(tree).props.onPress();
    });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits trimmed text and dismisses on Add', () => {
    const { tree, onSubmit, onDismiss } = renderPopup();
    typeKeyword(tree, '  NEFT  ');
    expect(addButton(tree).props.disabled).toBe(false);
    // Live preview in the section colour.
    expect(tree.root.findByProps({ children: 'NEFT' })).toBeTruthy();
    act(() => {
      addButton(tree).props.onPress();
    });
    expect(onSubmit).toHaveBeenCalledWith('NEFT');
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('resets the draft on every open', () => {
    const onSubmit = jest.fn();
    const onDismiss = jest.fn();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <SmsKeywordAddPopup
          visible={false}
          title="Add keyword"
          variant="expense"
          existing={[]}
          onSubmit={onSubmit}
          onDismiss={onDismiss}
        />,
      );
    });
    act(() => {
      tree!.update(
        <SmsKeywordAddPopup
          visible
          title="Add keyword"
          variant="expense"
          existing={[]}
          onSubmit={onSubmit}
          onDismiss={onDismiss}
        />,
      );
    });
    act(() => {
      jest.advanceTimersByTime(OVERLAY_NATIVE_SHOW_FALLBACK_MS);
    });
    typeKeyword(tree!, 'NEFT');
    expect(addButton(tree!).props.disabled).toBe(false);
    act(() => {
      tree!.update(
        <SmsKeywordAddPopup
          visible={false}
          title="Add keyword"
          variant="expense"
          existing={[]}
          onSubmit={onSubmit}
          onDismiss={onDismiss}
        />,
      );
    });
    act(() => {
      tree!.update(
        <SmsKeywordAddPopup
          visible
          title="Add keyword"
          variant="expense"
          existing={[]}
          onSubmit={onSubmit}
          onDismiss={onDismiss}
        />,
      );
    });
    act(() => {
      jest.advanceTimersByTime(OVERLAY_NATIVE_SHOW_FALLBACK_MS);
    });
    expect(addButton(tree!).props.disabled).toBe(true);
  });
});
