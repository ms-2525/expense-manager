/**
 * FormFooter Cancel · Delete · Save must fire on deliberate taps.
 * Account edit (and all full-screen forms) rely on this dock.
 */

import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { FORM_ACTION_PRESS_PROPS } from '@/ui/components/AppPressable';
import { FormFooter } from '@/ui/components/formFooterStyles';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

const ACTION_LABELS = ['Cancel', 'Delete', 'Save'] as const;

/**
 * Outermost node per footer segment (AppPressable may nest a Pressable with
 * the same a11y props — pick the shallowest match per label).
 */
function findSegmentByLabel(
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

describe('FormFooter', () => {
  it('wires Cancel, Delete, and Save so onPress reaches the parent handlers', () => {
    const onCancel = jest.fn();
    const onDelete = jest.fn();
    const onSave = jest.fn();

    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <FormFooter
          onCancel={onCancel}
          onDelete={onDelete}
          onSave={onSave}
        />,
      );
    });

    const cancel = findSegmentByLabel(tree!.root, 'Cancel');
    const del = findSegmentByLabel(tree!.root, 'Delete');
    const save = findSegmentByLabel(tree!.root, 'Save');

    act(() => {
      cancel.props.onPress();
    });
    act(() => {
      del.props.onPress();
    });
    act(() => {
      save.props.onPress();
    });

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it('exports FORM_ACTION_PRESS_PROPS so CTAs never cancel-on-move', () => {
    // Contract shared with Button + FormFooter — slight thumb drift must fire.
    expect(FORM_ACTION_PRESS_PROPS.cancelOnMove).toBe(false);
  });

  it('disables all actions while saving so double-submit cannot race', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <FormFooter
          onCancel={() => {}}
          onDelete={() => {}}
          onSave={() => {}}
          saving
        />,
      );
    });

    for (const label of ACTION_LABELS) {
      const btn = findSegmentByLabel(tree!.root, label);
      expect(btn.props.disabled).toBe(true);
    }
  });
});
