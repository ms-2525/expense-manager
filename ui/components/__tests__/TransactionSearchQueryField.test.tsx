/**
 * Search + Apply cashback share one Notes or T-id well.
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import React, { createRef } from 'react';
import { Keyboard, StyleSheet, TextInput } from 'react-native';
import renderer, { act } from 'react-test-renderer';

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

import { iconSize } from '@/ui/theme/tokens';

import { TransactionSearchQueryField } from '../TransactionSearchQueryField';

const root = path.join(__dirname, '../../..');

describe('TransactionSearchQueryField', () => {
  it('is used by Search and Apply cashback, not a copied well', () => {
    const search = fs.readFileSync(
      path.join(root, 'app/transactions/search.tsx'),
      'utf8',
    );
    const apply = fs.readFileSync(
      path.join(root, 'ui/analysis/CashbackRatesApplyScreen.tsx'),
      'utf8',
    );
    expect(search).toContain('TransactionSearchQueryField');
    expect(search).not.toContain('placeholder="Notes or T-id"');
    expect(apply).toContain('TransactionSearchQueryField');
    expect(apply).not.toContain('placeholder="Notes or T-id"');
  });

  it('clears the query and hides the keyboard', () => {
    const onChangeText = jest.fn();
    const inputRef = createRef<TextInput>();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <TransactionSearchQueryField
          value="milk"
          onChangeText={onChangeText}
          inputRef={inputRef}
        />,
      );
    });
    const blur = jest.spyOn(TextInput.prototype, 'blur').mockImplementation();
    const dismiss = jest.spyOn(Keyboard, 'dismiss').mockImplementation();
    try {
      const clear = tree!.root.find(
        (n) =>
          n.props.accessibilityRole === 'button' &&
          n.props.accessibilityLabel === 'Clear search',
      );
      act(() => {
        clear.props.onPressIn();
        clear.props.onPress();
      });
      expect(onChangeText).toHaveBeenCalledWith('');
      expect(blur).toHaveBeenCalled();
      expect(dismiss).toHaveBeenCalled();
      expect(tree!.root.findByType(TextInput).props.value).toBeUndefined();
      expect(
        StyleSheet.flatten(
          tree!.root.findByProps({ testID: 'search-clear-slot' }).props.style,
        ).width,
      ).toBe(iconSize.close);
    } finally {
      blur.mockRestore();
      dismiss.mockRestore();
    }
  });
});
