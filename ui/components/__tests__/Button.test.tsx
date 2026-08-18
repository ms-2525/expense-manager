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

  it('paints filled success with the same solid chrome as primary', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <Button
          label="Restore"
          variant="success"
          filled
          onPress={() => {}}
        />,
      );
    });

    const text = tree!.root.findByType(Text);
    const textStyle = Array.isArray(text.props.style)
      ? Object.assign({}, ...text.props.style.filter(Boolean))
      : text.props.style;
    expect(textStyle.color).toBe('#ffffff');

    const pill = tree!.root.findAll(
      (node) =>
        node.props?.style != null &&
        Array.isArray(node.props.style) &&
        node.props.style.some(
          (s: { backgroundColor?: string } | false) =>
            s && s.backgroundColor === colors.accentGreen,
        ),
    );
    expect(pill.length).toBeGreaterThan(0);
  });

  it('paints filled danger with the same solid chrome as primary', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <Button
          label="Discard"
          variant="danger"
          filled
          onPress={() => {}}
        />,
      );
    });

    const text = tree!.root.findByType(Text);
    const textStyle = Array.isArray(text.props.style)
      ? Object.assign({}, ...text.props.style.filter(Boolean))
      : text.props.style;
    expect(textStyle.color).toBe('#ffffff');
    expect(textStyle.fontFamily).not.toBeUndefined();

    const pill = tree!.root.findAll(
      (node) =>
        node.props?.style != null &&
        Array.isArray(node.props.style) &&
        node.props.style.some(
          (s: { backgroundColor?: string } | false) =>
            s && s.backgroundColor === colors.accentRed,
        ),
    );
    expect(pill.length).toBeGreaterThan(0);
  });
});
