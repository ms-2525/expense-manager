/**
 * Date sheet month ‹ › must be 36 circle rings (HeaderIconButton paint).
 */

import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { colors, iconSize, radii, space } from '@/ui/theme/tokens';

const pickerProps: { styles?: Record<string, object> } = {};

jest.mock('react-native-ui-datepicker', () => {
  const React = require('react');
  return {
    __esModule: true,
    default: (props: { styles?: Record<string, object> }) => {
      pickerProps.styles = props.styles;
      return null;
    },
    useDefaultStyles: () => ({}),
  };
});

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
    }) => (visible ? <View testID="date-sheet">{children}</View> : null),
  };
});

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

import { DateField } from '../DateField';

describe('DateField month nav', () => {
  it('puts a 36 circle ring on previous and next month', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <DateField
          label="Date"
          valueIso="2026-08-15"
          dateDisplayFormat="DD-MM-YYYY"
          onChangeIso={() => undefined}
        />,
      );
    });

    const open = tree!.root.find(
      (node) =>
        node.props.accessibilityRole === 'button' &&
        typeof node.props.accessibilityLabel === 'string' &&
        (node.props.accessibilityLabel as string).startsWith('Date'),
    );
    act(() => {
      open.props.onPress();
    });

    const ring = {
      width: space[36],
      height: space[36],
      borderRadius: radii.pill,
      borderWidth: 1,
      borderColor: colors.textMuted,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 0,
    };
    expect(pickerProps.styles?.button_prev).toEqual(ring);
    expect(pickerProps.styles?.button_next).toEqual(ring);
    expect(pickerProps.styles?.button_prev_image).toMatchObject({
      width: iconSize.header,
      height: iconSize.header,
    });
    expect(pickerProps.styles?.button_next_image).toMatchObject({
      width: iconSize.header,
      height: iconSize.header,
    });
  });
});
