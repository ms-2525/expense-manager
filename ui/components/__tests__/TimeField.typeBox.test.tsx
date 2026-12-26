/**
 * TimeField sheet type box is isolated from the wheel tree: incomplete typing
 * does not touch wheel state, wheel picks sync the box, and Done commits.
 */

import React from 'react';
import { TextInput } from 'react-native';
import renderer, { act } from 'react-test-renderer';

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

jest.mock('@/ui/components/CenteredOverlay', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    CenteredOverlay: ({
      visible,
      children,
    }: {
      visible: boolean;
      children: React.ReactNode;
    }) => (visible ? <View>{children}</View> : null),
  };
});

jest.mock('@/ui/components/TimeWheelColumn', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    TimeWheelColumn: (props: { label: string }) => (
      <View testID={`wheel-${props.label.trim()}`} />
    ),
  };
});

import { Button } from '../Button';
import { PickerSheetTypeField } from '../PickerSheetTypeField';
import { TimeField } from '../TimeField';
import { TimeWheelColumn } from '../TimeWheelColumn';

describe('TimeField sheet type box', () => {
  it('keeps wheels stable while typing and syncs text on wheel picks', () => {
    const onChangeHm = jest.fn();
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <TimeField
          label="Time"
          valueHm="14:30"
          timeDisplayFormat="24h"
          onChangeHm={onChangeHm}
        />,
      );
    });

    const open = tree.root.find(
      (node) =>
        node.props.accessibilityRole === 'button' &&
        typeof node.props.accessibilityLabel === 'string' &&
        (node.props.accessibilityLabel as string).startsWith('Time'),
    );
    act(() => {
      open.props.onPress();
    });

    expect(tree.root.findByType(PickerSheetTypeField).props.value).toBe('14:30');

    const input = tree.root.findByType(TextInput);
    act(() => {
      input.props.onChangeText('9');
    });
    expect(tree.root.findByType(PickerSheetTypeField).props.value).toBe('9');

    const wheels = () => tree.root.findAllByType(TimeWheelColumn);
    const hour = wheels().find((w) => w.props.label === 'Hour');
    const min = wheels().find((w) => w.props.label === 'Min');
    expect(hour?.props.selected).toBe(14);
    expect(min?.props.selected).toBe(30);

    act(() => {
      hour!.props.onSelect(9);
      min!.props.onSelect(15);
    });
    expect(tree.root.findByType(PickerSheetTypeField).props.value).toBe('09:15');

    const done = tree.root
      .findAllByType(Button)
      .find((b) => b.props.label === 'Done');
    act(() => {
      done!.props.onPress();
    });
    expect(onChangeHm).toHaveBeenCalledWith('09:15');
  });
});
