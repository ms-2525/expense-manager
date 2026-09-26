import * as fs from 'node:fs';
import * as path from 'node:path';
import React from 'react';
import { Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import renderer, { act } from 'react-test-renderer';

import { focusHostTextInput } from '@/ui/components/focusHostTextInput';
import { KeyboardAwareScroll } from '@/ui/components/KeyboardAwareScroll';
import { RemarksField } from '@/ui/components/RemarksField';
import { remarksFieldGroupStyle } from '@/ui/components/transactionFormChrome';
import { transactionFormLayoutStyles } from '@/ui/components/transactionFormLayoutStyles';
import { space } from '@/ui/theme/tokens';

function suggestionListOf(tree: renderer.ReactTestRenderer) {
  return tree.root.findByProps({ testID: 'remarks-suggestions' });
}

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

jest.mock('@/ui/components/focusHostTextInput', () => ({
  focusHostTextInput: jest.fn(() => jest.fn()),
}));

let mockPastNotes: string[] = [];
jest.mock('@/ui/hooks/useRemarkSuggestions', () => ({
  useRemarkSuggestions: () => mockPastNotes,
}));

function wellOf(tree: renderer.ReactTestRenderer) {
  const well = tree.root.findAllByType(View).find((node) => {
    const style = StyleSheet.flatten(node.props.style);
    return (
      style?.minHeight === space[52] &&
      node.findAllByType(TextInput).length > 0
    );
  });
  if (!well) {
    throw new Error('expected remarks well View wrapping TextInput');
  }
  return well;
}

describe('RemarksField', () => {
  beforeEach(() => {
    mockPastNotes = [];
  });

  it('uses a TextField-style View well, not a Pressable around the notes input', () => {
    const src = fs.readFileSync(
      path.join(__dirname, '../RemarksField.tsx'),
      'utf8',
    );
    expect(src).not.toMatch(/\{\s*\.\.\.FORM_ACTION_PRESS_PROPS/);
    expect(src).not.toMatch(
      /import\s*\{[^}]*FORM_ACTION_PRESS_PROPS/,
    );
    expect(src).not.toMatch('useSuppressPreKeyboardFocusScroll');

    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <RemarksField value="" onChangeText={() => {}} />,
      );
    });

    const well = wellOf(tree!);
    expect(well.type).toBe(View);
    expect(well.props.onPress).toBeUndefined();
    expect(well.props.onPressIn).toBeUndefined();

    const input = tree!.root.findByType(TextInput);
    const inputStyle = StyleSheet.flatten(input.props.style);
    expect(inputStyle.paddingVertical).toBe(space[12]);
    expect(inputStyle.height).toBe(space[52]);
    expect(input.props.scrollEnabled).not.toBe(false);

    act(() => {
      input.props.onContentSizeChange?.({
        nativeEvent: { contentSize: { height: space[52], width: 280 } },
      });
    });
    expect(StyleSheet.flatten(input.props.style).height).toBe(space[52]);
  });

  it('does not attach a well press handler when read-only', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <RemarksField
          value="Saved note"
          onChangeText={() => {}}
          editable={false}
        />,
      );
    });

    const well = wellOf(tree!);
    expect(well.props.onPress).toBeUndefined();
    expect(tree!.root.findByType(TextInput).props.editable).toBe(false);
  });

  it('does not lock form scroll before guided remarks focus on Android', () => {
    const originalOs = Platform.OS;
    Object.defineProperty(Platform, 'OS', {
      configurable: true,
      get: () => 'android',
    });
    try {
      let tree: renderer.ReactTestRenderer;
      act(() => {
        tree = renderer.create(
          <KeyboardAwareScroll>
            <RemarksField
              value=""
              onChangeText={() => {}}
              focusRequestId={0}
            />
          </KeyboardAwareScroll>,
        );
      });

      act(() => {
        tree!.update(
          <KeyboardAwareScroll>
            <RemarksField
              value=""
              onChangeText={() => {}}
              focusRequestId={1}
            />
          </KeyboardAwareScroll>,
        );
      });

      expect(
        tree!.root.findByType(KeyboardAwareScrollView).props.scrollEnabled,
      ).not.toBe(false);
    } finally {
      Object.defineProperty(Platform, 'OS', {
        configurable: true,
        get: () => originalOs,
      });
    }
  });

  it('does not open suggestions when guided focusRequestId bumps', () => {
    mockPastNotes = ['Ice Cream', 'Ice Cream for Mummy'];
    let tree: renderer.ReactTestRenderer;

    act(() => {
      tree = renderer.create(
        <RemarksField
          value=""
          onChangeText={() => {}}
          accountId="acc-1"
          categoryId="cat-1"
          focusRequestId={0}
        />,
      );
    });

    act(() => {
      tree!.update(
        <RemarksField
          value=""
          onChangeText={() => {}}
          accountId="acc-1"
          categoryId="cat-1"
          focusRequestId={1}
        />,
      );
    });

    const input = tree!.root.findByType(TextInput);
    expect(input.props.autoFocus).toBeFalsy();
    expect(tree!.root.findAllByProps({ testID: 'remarks-suggestions' })).toHaveLength(
      0,
    );

    act(() => {
      input.props.onFocus?.();
    });
    expect(tree!.root.findAllByProps({ testID: 'remarks-suggestions' })).toHaveLength(
      0,
    );
  });

  it('does not show suggestions for a pre-filled value until the user edits', () => {
    mockPastNotes = ['Ice Cream', 'Ice Cream for Mummy', 'Natural Ice Cream'];
    let tree: renderer.ReactTestRenderer;

    act(() => {
      tree = renderer.create(
        <RemarksField
          value="ice cream"
          onChangeText={() => {}}
          accountId="acc-1"
          categoryId="cat-1"
        />,
      );
    });

    expect(tree!.root.findAllByProps({ testID: 'remarks-suggestions' })).toHaveLength(
      0,
    );

    const input = tree!.root.findByType(TextInput);
    act(() => {
      input.props.onFocus?.();
    });
    expect(tree!.root.findAllByProps({ testID: 'remarks-suggestions' })).toHaveLength(
      0,
    );
  });

  it('renders suggestions above the input after the user edits remarks', () => {
    mockPastNotes = ['Ice Cream', 'Ice Cream for Mummy', 'Natural Ice Cream'];

    function Harness() {
      const [value, setValue] = React.useState('ice cream');
      return (
        <RemarksField
          value={value}
          onChangeText={setValue}
          accountId="acc-1"
          categoryId="cat-1"
        />
      );
    }

    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<Harness />);
    });

    const input = tree!.root.findByType(TextInput);
    act(() => {
      input.props.onChangeText('ice crea');
    });

    const scroll = suggestionListOf(tree!);
    expect(StyleSheet.flatten(scroll.props.style)).toEqual(
      expect.objectContaining({
        position: 'absolute',
        bottom: '100%',
      }),
    );

    const rowTexts = scroll
      .findAllByType(Text)
      .map((node) => node.props.children)
      .filter((child): child is string => typeof child === 'string');

    expect(rowTexts[rowTexts.length - 1]).toBe('Ice Cream');
    expect(rowTexts[0]).toBe('Natural Ice Cream');
    expect(tree!.root.findAllByType(TextInput)).toHaveLength(1);

    expect(scroll.props.nestedScrollEnabled).toBe(true);
    expect(scroll.props.scrollEnabled).not.toBe(false);
    expect(typeof scroll.props.onScrollBeginDrag).toBe('function');
    expect(typeof scroll.props.onContentSizeChange).toBe('function');
  });

  it('keeps the accept tick inside the one-line well height', () => {
    mockPastNotes = ['Ice Cream'];

    function Harness() {
      const [value, setValue] = React.useState('ice');
      return (
        <RemarksField
          value={value}
          onChangeText={setValue}
          accountId="acc-1"
          categoryId="cat-1"
        />
      );
    }

    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<Harness />);
    });
    act(() => {
      tree!.root.findByType(TextInput).props.onChangeText('ice c');
    });

    const well = wellOf(tree!);
    const tick = tree!.root.findByProps({
      accessibilityLabel: 'Keep typed notes and hide suggestions',
    });
    const wellStyle = StyleSheet.flatten(well.props.style);
    const tickStyle = StyleSheet.flatten(tick.props.style);

    expect(wellStyle.minHeight).toBe(space[52]);
    expect(wellStyle.paddingVertical).toBeUndefined();
    expect(tickStyle.position).toBe('absolute');
    expect(tickStyle.height).toBe(space[52]);
    expect(tickStyle.height as number).toBeLessThanOrEqual(
      wellStyle.minHeight as number,
    );
    expect(tree!.root.findByType(TextInput).props.value).toBeUndefined();
  });

  it('does not disable the form scroll while suggestions are open', () => {
    mockPastNotes = [
      'Ice Cream',
      'Ice Cream for Mummy',
      'Natural Ice Cream',
      'Ice Cream Sundae',
      'Ice Cream Cake',
      'Ice Cream Sandwich',
      'Ice Cream Cone',
      'Ice Cream Bar',
      'Ice Cream Float',
      'Ice Cream Shake',
    ];

    function Harness() {
      const [value, setValue] = React.useState('ice cream');
      return (
        <KeyboardAwareScroll>
          <RemarksField
            value={value}
            onChangeText={setValue}
            accountId="acc-1"
            categoryId="cat-1"
          />
        </KeyboardAwareScroll>
      );
    }

    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<Harness />);
    });

    const input = tree!.root.findByType(TextInput);
    act(() => {
      input.props.onChangeText('ice crea');
    });

    expect(suggestionListOf(tree!).props.nestedScrollEnabled).toBe(true);
    expect(
      tree!.root.findByType(KeyboardAwareScrollView).props.scrollEnabled,
    ).not.toBe(false);
  });

  it('grows input height from the notes field contentSize only', () => {
    let tree: renderer.ReactTestRenderer;
    const longValue =
      'Hot chocolate - nothing Before Coffee with extra detail for wrap';

    act(() => {
      tree = renderer.create(
        <RemarksField value={longValue} onChangeText={() => {}} />,
      );
    });

    const input = tree!.root.findByType(TextInput);
    // Jest RN platform is iOS: contentSize is text-only, pad is added in JS.
    act(() => {
      input.props.onContentSizeChange?.({
        nativeEvent: { contentSize: { height: 66, width: 280 } },
      });
    });

    expect(StyleSheet.flatten(input.props.style).height).toBe(66 + 2 * space[12]);
  });

  it('does not unclip overflow on every field group — only the Remarks host', () => {
    expect(StyleSheet.flatten(transactionFormLayoutStyles.group)).not.toEqual(
      expect.objectContaining({ overflow: 'visible' }),
    );
    expect(StyleSheet.flatten(remarksFieldGroupStyle)).toEqual(
      expect.objectContaining({ overflow: 'visible', zIndex: 3 }),
    );
  });

  it('asks focusHostTextInput when guided focusRequestId bumps, and cancels on unmount', () => {
    const cancel = jest.fn();
    (focusHostTextInput as jest.Mock).mockReset();
    (focusHostTextInput as jest.Mock).mockReturnValue(cancel);
    let tree: renderer.ReactTestRenderer;

    act(() => {
      tree = renderer.create(
        <RemarksField
          value=""
          onChangeText={() => {}}
          focusRequestId={0}
        />,
      );
    });
    expect(focusHostTextInput).not.toHaveBeenCalled();

    act(() => {
      tree!.update(
        <RemarksField
          value=""
          onChangeText={() => {}}
          focusRequestId={1}
        />,
      );
    });
    expect(focusHostTextInput).toHaveBeenCalledTimes(1);
    expect(focusHostTextInput).toHaveBeenCalledWith(expect.anything());

    act(() => {
      tree!.update(
        <RemarksField
          value=""
          onChangeText={() => {}}
          focusRequestId={1}
        />,
      );
    });
    expect(focusHostTextInput).toHaveBeenCalledTimes(1);

    act(() => {
      tree!.unmount();
    });
    expect(cancel).toHaveBeenCalledTimes(1);
  });

  it('does not ask for the keyboard when guided focus bumps on a read-only field', () => {
    (focusHostTextInput as jest.Mock).mockClear();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <RemarksField
          value="Saved"
          onChangeText={() => {}}
          editable={false}
          focusRequestId={0}
        />,
      );
    });
    act(() => {
      tree!.update(
        <RemarksField
          value="Saved"
          onChangeText={() => {}}
          editable={false}
          focusRequestId={1}
        />,
      );
    });
    expect(focusHostTextInput).not.toHaveBeenCalled();
  });

  it('stops the automatic keyboard retry when the user touches remarks', () => {
    const cancel = jest.fn();
    (focusHostTextInput as jest.Mock).mockReset();
    (focusHostTextInput as jest.Mock).mockReturnValue(cancel);
    let tree: renderer.ReactTestRenderer;

    act(() => {
      tree = renderer.create(
        <RemarksField value="" onChangeText={() => {}} focusRequestId={0} />,
      );
    });
    act(() => {
      tree!.update(
        <RemarksField value="" onChangeText={() => {}} focusRequestId={1} />,
      );
    });
    expect(focusHostTextInput).toHaveBeenCalledTimes(1);
    expect(cancel).not.toHaveBeenCalled();

    act(() => {
      tree!.root.findByType(TextInput).props.onPressIn();
    });
    expect(cancel).toHaveBeenCalledTimes(1);

    act(() => {
      tree!.unmount();
    });
    // Cleanup calls the same cancel again. The real helper ignores a second call.
    expect(cancel).toHaveBeenCalledTimes(2);
  });
});
