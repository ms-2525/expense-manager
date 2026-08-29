import React from 'react';
import { Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { Button } from '@/ui/components/Button';
import { colors } from '@/ui/theme/tokens';

describe('Button', () => {
  it('shrinks long labels instead of clipping them', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <Button label="Share attachments zip" variant="success" onPress={() => {}} />,
      );
    });

    const text = tree!.root.findByType(Text);
    expect(text.props.numberOfLines).toBe(1);
    expect(text.props.adjustsFontSizeToFit).toBe(true);
    expect(text.props.minimumFontScale).toBe(0.75);
    expect(text.props.children).toBe('Share attachments zip');
  });

  function flattenStyle(style: unknown): Record<string, unknown> {
    if (Array.isArray(style)) {
      return Object.assign(
        {},
        ...style.filter(Boolean).map(flattenStyle),
      );
    }
    return style && typeof style === 'object'
      ? (style as Record<string, unknown>)
      : {};
  }

  it('uses the Cancel chip (navy surface, no solid fill) for go and destroy', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <>
          <Button label="Create & share" variant="success" onPress={() => {}} />
          <Button label="Replace all data" variant="danger" onPress={() => {}} />
          <Button label="Choose file" variant="primary" onPress={() => {}} />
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
    expect(flattenStyle(texts[2].props.style).color).toBe(
      colors.primaryInk,
    );

    const pills = tree!.root.findAll(
      (node) =>
        node.props?.style != null &&
        Array.isArray(node.props.style) &&
        node.props.style.some(
          (s: { backgroundColor?: string } | false) =>
            s && s.backgroundColor === colors.surface,
        ),
    );
    expect(pills.length).toBeGreaterThanOrEqual(3);

    const solid = tree!.root.findAll(
      (node) =>
        node.props?.style != null &&
        Array.isArray(node.props.style) &&
        node.props.style.some(
          (s: { backgroundColor?: string } | false) =>
            s &&
            (s.backgroundColor === colors.primary ||
              s.backgroundColor === colors.primaryInk ||
              s.backgroundColor === colors.accentGreen ||
              s.backgroundColor === colors.accentRed),
        ),
    );
    expect(solid).toHaveLength(0);
  });
});
