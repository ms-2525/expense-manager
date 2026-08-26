import React from 'react';
import { StyleSheet } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { colors, fonts, fontSize, radii } from '@/ui/theme/tokens';

import { BillTrackerSourceCycle } from '../ui/BillTrackerSourceCycle';

describe('BillTrackerSourceCycle', () => {
  it('paints a selected FilterChip smaller than the title and cycles on press', () => {
    const onSelect = jest.fn();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <BillTrackerSourceCycle
          selectedKey="all"
          accountCount={3}
          trackerCount={2}
          onSelect={onSelect}
        />,
      );
    });
    const btn = tree!.root.find(
      (node) => node.props.accessibilityRole === 'button',
    );
    expect(btn.props.accessibilityState).toEqual({ selected: true });
    const label = tree!.root.findByProps({ children: 'All' });
    const labelStyle = StyleSheet.flatten(label.props.style);
    expect(labelStyle.fontSize).toBe(fontSize.base);
    expect(labelStyle.fontFamily).toBe(fonts.bold);
    expect(labelStyle.fontSize).toBeLessThan(fontSize['2xl']);
    const well = label.parent;
    expect(StyleSheet.flatten(well!.props.style).borderRadius).toBe(
      radii.pill,
    );
    expect(tree!.root.findByProps({ children: 5 })).toBeTruthy();
    act(() => {
      btn.props.onPress();
    });
    expect(onSelect).toHaveBeenCalledWith('accounts');
  });

  it('paints the Trackers well Intelligence purple', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <BillTrackerSourceCycle
          selectedKey="trackers"
          accountCount={3}
          trackerCount={2}
          onSelect={jest.fn()}
        />,
      );
    });
    const label = tree!.root.findByProps({ children: 'Trackers' });
    const well = StyleSheet.flatten(label.parent!.props.style);
    expect(well.backgroundColor).toBe(colors.accentPurple);
    expect(StyleSheet.flatten(label.props.style).color).toBe(colors.background);
  });
});
