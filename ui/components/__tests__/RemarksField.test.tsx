import React from 'react';
import { Text, TextInput, View } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import {
  AppPressable,
  FORM_ACTION_PRESS_PROPS,
} from '@/ui/components/AppPressable';
import { RemarksField } from '@/ui/components/RemarksField';

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

jest.mock('@/ui/hooks/useRemarkSuggestions', () => ({
  useRemarkSuggestions: () => mockPastNotes,
}));

let mockPastNotes: string[] = [];

const mockSetFocusBelowInputExtra = jest.fn();
jest.mock('@/ui/components/KeyboardAwareScroll', () => ({
  useFocusBelowInputScrollExtra: () => mockSetFocusBelowInputExtra,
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
    mockSetFocusBelowInputExtra.mockClear();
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

  it('reports measured suggestion list height for keyboard scroll clearance', () => {
    mockPastNotes = ['Irb', 'ITC'];
    let tree: renderer.ReactTestRenderer;

    act(() => {
      tree = renderer.create(
        <RemarksField
          value="I"
          onChangeText={() => {}}
          accountId="acc-1"
          categoryId="cat-1"
        />,
      );
    });

    const input = tree!.root.findByType(TextInput);
    act(() => {
      input.props.onFocus?.();
    });

    const dropdown = tree!.root
      .findAllByType(View)
      .find((node) => typeof node.props.onLayout === 'function');
    expect(dropdown).toBeTruthy();

    act(() => {
      dropdown?.props.onLayout?.({
        nativeEvent: { layout: { height: 200, width: 300, x: 0, y: 0 } },
      });
    });

    expect(mockSetFocusBelowInputExtra).toHaveBeenCalledWith(206);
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
});
