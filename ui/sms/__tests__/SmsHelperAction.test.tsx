import React from 'react';
import { Text, View } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { confirmPaint } from '@/ui/components/dialogActionPaint';
import { SmsHelperAction } from '@/ui/sms/SmsHelperAction';
import { colors } from '@/ui/theme/tokens';

function flattenStyle(
  style: unknown,
): Record<string, unknown> {
  if (Array.isArray(style)) {
    return Object.assign({}, ...style.filter(Boolean).map(flattenStyle));
  }
  return style && typeof style === 'object'
    ? (style as Record<string, unknown>)
    : {};
}

describe('SmsHelperAction', () => {
  it('paints Soft refresh as a success well and Hard refresh as a danger well', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <>
          <SmsHelperAction
            label="Soft refresh"
            {...confirmPaint(false)}
            onPress={() => {}}
          />
          <SmsHelperAction
            label="Hard refresh"
            {...confirmPaint(true)}
            onPress={() => {}}
          />
        </>,
      );
    });

    const texts = tree!.root.findAllByType(Text);
    expect(flattenStyle(texts[0].props.style).color).toBe(
      colors.btnSuccessLabel,
    );
    expect(flattenStyle(texts[1].props.style).color).toBe(
      colors.btnDangerLabel,
    );

    const pills = tree!.root.findAllByType(View).filter((node) => {
      const style = flattenStyle(node.props.style);
      return (
        style.backgroundColor === colors.surface &&
        (style.borderColor === colors.btnSuccessBorder ||
          style.borderColor === colors.btnDangerBorder)
      );
    });
    expect(pills).toHaveLength(2);
  });
});
