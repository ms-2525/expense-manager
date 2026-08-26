import React from 'react';
import { StyleSheet, Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { FilterChip, FilterChipStrip } from '@/ui/components/FilterChipStrip';
import { horizontalChipNoTruncate } from '@/ui/components/horizontalChipNoTruncate';
import { TransactionSearchActiveChipStrip } from '@/ui/components/TransactionSearchActiveChipStrip';

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

const LONG_LABEL = 'Very Long Category Name That Used To Ellipsize';

function flattenStyle(style: unknown): {
  maxWidth?: unknown;
  flexShrink?: unknown;
} {
  return StyleSheet.flatten(style as never) ?? {};
}

function expectFullWidthChipLabel(label: renderer.ReactTestInstance) {
  expect(label.props.numberOfLines).toBe(1);
  expect(flattenStyle(label.props.style).flexShrink).toBe(0);
  const chip = label.parent;
  expect(chip).toBeTruthy();
  expect(flattenStyle(chip!.props.style).maxWidth).toBeUndefined();
  expect(flattenStyle(chip!.props.style).flexShrink).toBe(0);
}

describe('horizontalChipNoTruncate', () => {
  it('keeps chip and label from shrinking', () => {
    expect(horizontalChipNoTruncate.chip.flexShrink).toBe(0);
    expect(horizontalChipNoTruncate.label.flexShrink).toBe(0);
  });
});

describe('TransactionSearchActiveChipStrip', () => {
  it('shows a long applied-filter label without a width cap', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <TransactionSearchActiveChipStrip
          chips={[
            {
              key: 'cat-1',
              label: LONG_LABEL,
              group: 'categories',
              removeId: 'cat-1',
            },
          ]}
          onRemove={() => {}}
        />,
      );
    });

    const label = tree!.root.findAllByType(Text).find((node) => {
      return node.props.children === LONG_LABEL;
    });
    expect(label).toBeTruthy();
    expectFullWidthChipLabel(label!);
  });
});

describe('FilterChip', () => {
  it('shows a leading emoji and a clear button without a second count in the label', () => {
    const onClear = jest.fn();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <FilterChip
          chip={{
            key: 'categories',
            label: 'Categories',
            count: 2,
            emoji: '⛽',
            onClear,
            clearAccessibilityLabel: 'Clear category filter',
          }}
          selected
          onPress={() => {}}
        />,
      );
    });
    const emoji = tree!.root.findAllByType(Text).find((node) => {
      return node.props.children === '⛽';
    });
    expect(emoji).toBeTruthy();
    const clear = tree!.root.findAll(
      (node) =>
        node.props.accessibilityRole === 'button' &&
        node.props.accessibilityLabel === 'Clear category filter' &&
        typeof node.props.onPress === 'function',
    );
    expect(clear.length).toBeGreaterThan(0);
    expect(
      tree!.root.findAllByType(Text).filter((node) => node.props.children === 2),
    ).toHaveLength(1);
  });
});

describe('FilterChipStrip', () => {
  it('shows a long type-chip label without a width cap', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <FilterChipStrip
          chips={[{ key: 'long', label: LONG_LABEL }]}
          selectedKey="long"
          onSelect={() => {}}
        />,
      );
    });

    const label = tree!.root.findAllByType(Text).find((node) => {
      return node.props.children === LONG_LABEL;
    });
    expect(label).toBeTruthy();
    expectFullWidthChipLabel(label!);
  });
});
