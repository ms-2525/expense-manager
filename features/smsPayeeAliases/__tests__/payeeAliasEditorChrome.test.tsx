/**
 * Alias add row: the dashed + Add alias row is tinted neutral to match the
 * alias chips — same `smsKeywordAddAccent` rule as the SMS Helper keyword
 * rows (account rows use 'neutral' too).
 */

import React from 'react';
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

import { DashedFieldButton } from '@/ui/components/DashedFieldButton';
import {
  smsKeywordAddAccent,
  smsKeywordChipPalette,
} from '@/ui/sms/SmsKeywordChips';

import { PayeeAliasEditor } from '../ui/PayeeAliasEditor';

describe('PayeeAliasEditor add row', () => {
  it('tints the add row neutral to match the alias chips', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <PayeeAliasEditor
          aliases={['apl']}
          onChange={() => {}}
          payeeName="Amazon Pay"
          payeeId="payee-1"
          pool={[]}
        />,
      );
    });
    const palette = smsKeywordChipPalette.neutral;
    expect(tree!.root.findByType(DashedFieldButton).props.accent).toEqual({
      borderColor: palette.borderColor,
      backgroundColor: palette.backgroundColor,
      textColor: palette.textColor,
    });
    expect(tree!.root.findByType(DashedFieldButton).props.accent).toEqual(
      smsKeywordAddAccent('neutral'),
    );
  });
});
