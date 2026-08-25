import React from 'react';
import { TextInput } from 'react-native';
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
  useRemarkSuggestions: () => [],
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
});
