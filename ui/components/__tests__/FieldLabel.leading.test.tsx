import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { FieldLabel } from '../FieldLabel';

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

describe('FieldLabel leading title action', () => {
  it('places the leading control immediately left of the gear', () => {
    const onLeading = jest.fn();
    const onGear = jest.fn();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <FieldLabel
          label="Cashback %"
          onLeadingPress={onLeading}
          leadingIcon="pricetag-outline"
          leadingAccessibilityLabel="Open cashback rates report"
          onGearPress={onGear}
          gearAccessibilityLabel="Manage cashback rates"
        />,
      );
    });
    const buttons = tree!.root.findAll(
      (node) =>
        node.props.accessibilityRole === 'button' &&
        typeof node.props.onPress === 'function' &&
        typeof node.props.accessibilityLabel === 'string',
    );
    const seen = new Set<string>();
    const unique = buttons.filter((b) => {
      const label = b.props.accessibilityLabel as string;
      if (seen.has(label)) return false;
      seen.add(label);
      return true;
    });
    const labels = unique.map((b) => b.props.accessibilityLabel);
    expect(labels).toEqual([
      'Open cashback rates report',
      'Manage cashback rates',
    ]);
    act(() => {
      unique[0]!.props.onPress();
    });
    expect(onLeading).toHaveBeenCalledTimes(1);
    expect(onGear).not.toHaveBeenCalled();
    act(() => {
      unique[1]!.props.onPress();
    });
    expect(onGear).toHaveBeenCalledTimes(1);
  });

  it('hides the leading control when onLeadingPress is omitted', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <FieldLabel
          label="Cashback %"
          onGearPress={() => undefined}
          gearAccessibilityLabel="Manage cashback rates"
        />,
      );
    });
    const labels = [
      ...new Set(
        tree!.root
          .findAll(
            (node) =>
              node.props.accessibilityRole === 'button' &&
              typeof node.props.onPress === 'function' &&
              typeof node.props.accessibilityLabel === 'string',
          )
          .map((b) => b.props.accessibilityLabel as string),
      ),
    ];
    expect(labels).toEqual(['Manage cashback rates']);
  });
});
