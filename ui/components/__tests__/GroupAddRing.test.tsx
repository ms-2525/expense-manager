import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { GroupAddRing } from '@/ui/components/GroupAddRing';
import { iconSize, space } from '@/ui/theme/tokens';

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

describe('GroupAddRing', () => {
  it('uses the solid add glyph (not header add-outline) and fires onPress', () => {
    const onPress = jest.fn();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <GroupAddRing
          accessibilityLabel="Add subcategory under Groceries"
          onPress={onPress}
        />,
      );
    });

    const btn = tree!.root.find(
      (node) =>
        node.props.accessibilityRole === 'button' &&
        node.props.accessibilityLabel === 'Add subcategory under Groceries',
    );
    const icon = tree!.root.findByProps({ name: 'add' });
    expect(icon.props.name).toBe('add');
    act(() => {
      btn.props.onPress();
    });
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('compact is 24px (bill-tracker cycle log), default stays 36px (Subcategories)', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <GroupAddRing
          size="compact"
          accessibilityLabel="Add sub-category budget"
          onPress={() => {}}
        />,
      );
    });
    const compactIcon = tree!.root.findByProps({ name: 'add' });
    expect(compactIcon.props.size).toBe(iconSize.chevron);
    expect(compactIcon.parent?.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ width: space[24], height: space[24] }),
      ]),
    );

    act(() => {
      tree = renderer.create(
        <GroupAddRing
          accessibilityLabel="Add subcategory under Groceries"
          onPress={() => {}}
        />,
      );
    });
    const defaultIcon = tree!.root.findByProps({ name: 'add' });
    expect(defaultIcon.props.size).toBe(iconSize.header);
    expect(defaultIcon.parent?.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ width: space[36], height: space[36] }),
      ]),
    );
  });
});
