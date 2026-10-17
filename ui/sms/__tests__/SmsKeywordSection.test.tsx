/**
 * Keyword section: the dashed + Add keyword row opens the shared popup
 * in the section colour (no header + button anymore).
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
import { SettingsDivider } from '@/ui/components/SettingsList';
import { smsKeywordChipPalette } from '../SmsKeywordChips';
import { SmsKeywordAddPopup } from '../SmsKeywordAddPopup';
import { SmsKeywordSection } from '../SmsKeywordSection';

describe('SmsKeywordSection add row', () => {
  let tree: renderer.ReactTestRenderer;

  afterEach(() => {
    // Opening the popup starts overlay readiness work; unmount before Jest
    // tears down the environment so that work is cancelled with the component.
    act(() => { tree.unmount(); });
  });

  it('opens the popup in the section variant', () => {
    const onChange = jest.fn();
    act(() => {
      tree = renderer.create(
        <SmsKeywordSection
          title="Expense keywords"
          detail="detail"
          keywords={['UPI']}
          defaultKeywords={['UPI']}
          variant="expense"
          onChange={onChange}
        />,
      );
    });
    expect(tree!.root.findByType(SmsKeywordAddPopup).props.visible).toBe(
      false,
    );
    act(() => {
      tree!.root.findByType(DashedFieldButton).props.onPress();
    });
    const popup = tree!.root.findByType(SmsKeywordAddPopup);
    expect(popup.props.visible).toBe(true);
    expect(popup.props.title).toBe('Add keyword for Expense keywords');
    expect(popup.props.variant).toBe('expense');
    expect(popup.props.existing).toEqual(['UPI']);
  });

  it('tints the add row in the section colour', () => {
    act(() => {
      tree = renderer.create(
        <SmsKeywordSection
          title="Expense keywords"
          detail="detail"
          keywords={['UPI']}
          defaultKeywords={['UPI']}
          variant="expense"
          onChange={() => {}}
        />,
      );
    });
    const palette = smsKeywordChipPalette.expense;
    expect(tree!.root.findByType(DashedFieldButton).props.accent).toEqual({
      borderColor: palette.borderColor,
      backgroundColor: palette.backgroundColor,
      textColor: palette.textColor,
    });
  });

  it('closes the field with the shared hairline divider', () => {
    act(() => {
      tree = renderer.create(
        <SmsKeywordSection
          title="Expense keywords"
          detail="detail"
          keywords={['UPI']}
          defaultKeywords={['UPI']}
          variant="expense"
          onChange={() => {}}
        />,
      );
    });
    expect(tree!.root.findAllByType(SettingsDivider)).toHaveLength(1);
  });
});
