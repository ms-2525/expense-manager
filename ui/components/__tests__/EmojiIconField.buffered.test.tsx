/**
 * Emoji field keeps the native input uncontrolled (no controlled echo while
 * typing), normalizes pasted multi-glyph input to one emoji, and quick picks
 * still apply after typing.
 */

import React, { useState } from 'react';
import { TextInput } from 'react-native';
import renderer, { act } from 'react-test-renderer';

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

jest.mock('@/ui/emoji/useMasterEmojiPicker', () => ({
  useMasterEmojiPicker: () => ['🍔', '🚗'],
}));

jest.mock('@/ui/components/LeadingEmoji', () => ({
  LeadingEmoji: () => null,
  emojiGlyphTextStyle: {},
}));

import { AppPressable } from '../AppPressable';
import { EmojiIconField } from '../EmojiIconField';

function Harness({ onChange }: { onChange: (emoji: string) => void }) {
  const [value, setValue] = useState('');
  return (
    <EmojiIconField
      value={value}
      showLabel={false}
      onChange={(next) => {
        setValue(next);
        onChange(next);
      }}
    />
  );
}

function findQuickPick(tree: renderer.ReactTestRenderer, label: string) {
  return tree.root
    .findAllByType(AppPressable)
    .find((node) => node.props.accessibilityLabel === label);
}

describe('EmojiIconField buffered input', () => {
  it('normalizes pasted input to one emoji and still accepts quick picks', () => {
    const onChange = jest.fn();
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<Harness onChange={onChange} />);
    });

    const input = tree.root.findByType(TextInput);
    act(() => {
      input.props.onChangeText('🏦🏠');
    });
    expect(onChange).toHaveBeenLastCalledWith('🏦');
    expect(onChange).toHaveBeenCalledTimes(1);

    const quickPick = findQuickPick(tree, 'Choose 🚗');
    expect(quickPick).toBeDefined();
    act(() => {
      quickPick!.props.onPress();
    });
    expect(onChange).toHaveBeenLastCalledWith('🚗');
    expect(onChange).toHaveBeenCalledTimes(2);
  });
});
