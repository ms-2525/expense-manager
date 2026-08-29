/**
 * FormFooter Cancel · Delete · Save must fire on deliberate taps
 * and paint as Button chips (not the old tinted dock).
 */

import React from 'react';
import { View } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { FORM_ACTION_PRESS_PROPS } from '@/ui/components/AppPressable';
import { Button } from '@/ui/components/Button';
import { FormFooter } from '@/ui/components/formFooterStyles';
import { colors } from '@/ui/theme/tokens';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

const ACTION_LABELS = ['Cancel', 'Delete', 'Save'] as const;

function flattenStyle(style: unknown): Record<string, unknown> {
  if (Array.isArray(style)) {
    return Object.assign({}, ...style.filter(Boolean).map(flattenStyle));
  }
  return style && typeof style === 'object'
    ? (style as Record<string, unknown>)
    : {};
}

/**
 * Outermost node per footer action (Button wraps AppPressable — pick the
 * shallowest match per label).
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

  it('ignores a second Save tap until the first onSave promise settles', async () => {
    let release!: () => void;
    const onSave = jest.fn(
      () =>
        new Promise<void>((resolve) => {
          release = resolve;
        }),
    );

    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<FormFooter onSave={onSave} />);
    });

    const save = findSegmentByLabel(tree!.root, 'Save');
    act(() => {
      save.props.onPress();
      save.props.onPress();
    });
    expect(onSave).toHaveBeenCalledTimes(1);

    await act(async () => {
      release();
      await Promise.resolve();
    });

    act(() => {
      save.props.onPress();
    });
    expect(onSave).toHaveBeenCalledTimes(2);
  });

  it('uses Settings chip variants and hides Delete when onDelete is omitted', () => {
    let withDelete: renderer.ReactTestRenderer;
    let withoutDelete: renderer.ReactTestRenderer;
    act(() => {
      withDelete = renderer.create(
        <FormFooter
          onCancel={() => {}}
          onDelete={() => {}}
          onSave={() => {}}
        />,
      );
      withoutDelete = renderer.create(
        <FormFooter onCancel={() => {}} onSave={() => {}} />,
      );
    });

    const three = withDelete!.root.findAllByType(Button);
    expect(three.map((b) => b.props.variant)).toEqual([
      'secondary',
      'danger',
      'success',
    ]);
    expect(three.map((b) => b.props.label)).toEqual([
      'Cancel',
      'Delete',
      'Save',
    ]);

    const two = withoutDelete!.root.findAllByType(Button);
    expect(two.map((b) => b.props.variant)).toEqual(['secondary', 'success']);
    expect(two.map((b) => b.props.label)).toEqual(['Cancel', 'Save']);
  });

  it('sizes each Button with width 100%, not flex (Yoga collapse hazard)', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <FormFooter
          onCancel={() => {}}
          onDelete={() => {}}
          onSave={() => {}}
        />,
      );
    });

    const buttons = tree!.root.findAllByType(Button);
    expect(buttons).toHaveLength(3);
    for (const btn of buttons) {
      const style = flattenStyle(btn.props.style);
      expect(style.width).toBe('100%');
      expect(style.flex).toBeUndefined();
    }
  });

  it('skips home-indicator lift when safeArea is false (overlay footer)', () => {
    let withLift: renderer.ReactTestRenderer;
    let overlay: renderer.ReactTestRenderer;
    act(() => {
      withLift = renderer.create(<FormFooter onSave={() => {}} />);
      overlay = renderer.create(
        <FormFooter onSave={() => {}} safeArea={false} />,
      );
    });

    const lifted = flattenStyle(
      withLift!.root.findAllByType(View)[0]!.props.style,
    );
    const inset = flattenStyle(
      overlay!.root.findAllByType(View)[0]!.props.style,
    );
    expect(typeof lifted.paddingBottom).toBe('number');
    expect(typeof inset.paddingBottom).toBe('number');
    expect((lifted.paddingBottom as number) > (inset.paddingBottom as number)).toBe(
      true,
    );
  });

  it('does not paint the old amber / rose / green well fills', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <FormFooter
          onCancel={() => {}}
          onDelete={() => {}}
          onSave={() => {}}
        />,
      );
    });

    const wellFills = tree!.root.findAll((node) => {
      const bg = flattenStyle(node.props?.style).backgroundColor;
      return (
        bg === colors.btnSuccessBg ||
        bg === colors.btnWarningBg ||
        bg === colors.btnDangerBg
      );
    });
    expect(wellFills).toHaveLength(0);
  });
});
