import React from 'react';
import { StyleSheet, Text, TextInput } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import renderer, { act } from 'react-test-renderer';

import {
  AppPressable,
  FORM_ACTION_PRESS_PROPS,
} from '@/ui/components/AppPressable';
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

let mockPastNotes: string[] = [];
jest.mock('@/ui/hooks/useRemarkSuggestions', () => ({
  useRemarkSuggestions: () => mockPastNotes,
}));

function wellOf(tree: renderer.ReactTestRenderer) {
  const well = tree.root
    .findAllByType(AppPressable)
    .find((node) => node.findAllByType(TextInput).length > 0);
  if (!well) {
    throw new Error('expected remarks well AppPressable wrapping TextInput');
  }
  return well;
}

describe('RemarksField', () => {
  beforeEach(() => {
    mockPastNotes = [];
  });

  it('focuses from a press anywhere on the well when editable', () => {
    const focus = jest.spyOn(TextInput.prototype, 'focus').mockImplementation();

    try {
      let tree: renderer.ReactTestRenderer;
      act(() => {
        tree = renderer.create(
          <RemarksField value="" onChangeText={() => {}} />,
        );
      });

      const well = wellOf(tree!);
      expect(well?.type).toBe(AppPressable);
      expect(well?.props.cancelOnMove).toBe(FORM_ACTION_PRESS_PROPS.cancelOnMove);

      act(() => {
        well?.props.onPress();
      });
      expect(focus).toHaveBeenCalled();
    } finally {
      focus.mockRestore();
    }
  });

  it('does not focus from a well press when read-only', () => {
    const focus = jest.spyOn(TextInput.prototype, 'focus').mockImplementation();

    try {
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
      expect(well?.props.onPress).toBeUndefined();
      act(() => {
        well?.props.onPress?.();
      });
      expect(focus).not.toHaveBeenCalled();
    } finally {
      focus.mockRestore();
    }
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
    const padV = wellStyle.paddingVertical;
    const tickHeight = tickStyle.height;

    expect(wellStyle.minHeight).toBe(space[52]);
    expect(typeof padV).toBe('number');
    expect(typeof tickHeight).toBe('number');
    expect((tickHeight as number) + 2 * (padV as number)).toBeLessThanOrEqual(
      wellStyle.minHeight as number,
    );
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

  it('grows input height when a long pre-filled value is measured', () => {
    let tree: renderer.ReactTestRenderer;
    const longValue =
      'Hot chocolate - nothing Before Coffee with extra detail for wrap';

    act(() => {
      tree = renderer.create(
        <RemarksField value={longValue} onChangeText={() => {}} />,
      );
    });

    const input = tree!.root.findByType(TextInput);
    const measureText = tree!.root
      .findAllByType(Text)
      .find((node) => node.props.children === longValue);
    expect(measureText).toBeTruthy();

    act(() => {
      measureText?.props.onLayout?.({
        nativeEvent: { layout: { height: 66, width: 280, x: 0, y: 0 } },
      });
    });

    expect(input.props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ height: 66 })]),
    );
  });

  it('does not unclip overflow on every field group — only the Remarks host', () => {
    expect(StyleSheet.flatten(transactionFormLayoutStyles.group)).not.toEqual(
      expect.objectContaining({ overflow: 'visible' }),
    );
    expect(StyleSheet.flatten(remarksFieldGroupStyle)).toEqual(
      expect.objectContaining({ overflow: 'visible', zIndex: 3 }),
    );
  });
});
