import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { setWeekdayMaskBit } from '@/domain/recurring';
import { WEEKDAY_OPTIONS } from '@/ui/recurring/patternLabels';
import {
  WEEKDAY_MASK_PILL,
  WEEKDAY_MASK_PILL_ROW,
  WeekdayMaskPills,
} from '@/ui/recurring/WeekdayMaskPills';

/**
 * AppPressable nests a Pressable with the same a11y props — pick the
 * shallowest node that can actually fire onPress.
 */
function findDay(
  root: renderer.ReactTestInstance,
  label: string,
): renderer.ReactTestInstance {
  const matches = root.findAll(
    (node) =>
      node.props.accessibilityRole === 'button' &&
      node.props.accessibilityLabel === label &&
      typeof node.props.onPress === 'function',
  );
  expect(matches.length).toBeGreaterThan(0);
  return matches[0]!;
}

describe('WeekdayMaskPills', () => {
  it('keeps seven equal-flex pills on one nowrap row', () => {
    expect(WEEKDAY_OPTIONS.map((d) => d.label)).toEqual([
      'Mon',
      'Tue',
      'Wed',
      'Thu',
      'Fri',
      'Sat',
      'Sun',
    ]);
    expect(WEEKDAY_MASK_PILL_ROW).toMatchObject({
      flexDirection: 'row',
      flexWrap: 'nowrap',
    });
    expect(WEEKDAY_MASK_PILL).toMatchObject({ flex: 1, minWidth: 0 });
  });

  it('toggles the tapped weekday bit', () => {
    const onChange = jest.fn();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<WeekdayMaskPills mask={0} onChange={onChange} />);
    });

    act(() => {
      findDay(tree!.root, 'Sun').props.onPress();
    });
    expect(onChange).toHaveBeenCalledWith(setWeekdayMaskBit(0, 6, true));
  });

  it('marks selected days and disables presses when read-only', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <WeekdayMaskPills
          mask={setWeekdayMaskBit(0, 0, true)}
          onChange={() => undefined}
          disabled
        />,
      );
    });

    const monday = findDay(tree!.root, 'Mon');
    const tuesday = findDay(tree!.root, 'Tue');
    expect(monday.props.accessibilityState).toEqual({
      selected: true,
      disabled: true,
    });
    expect(monday.props.disabled).toBe(true);
    expect(tuesday.props.accessibilityState.selected).toBe(false);
  });
});
