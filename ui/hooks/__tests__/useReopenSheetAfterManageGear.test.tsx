/**
 * Regression: inline `onReopen={() => setOpen(true)}` must not eat the
 * Back-to-sheet gate while the host screen is still focused (closeSheet
 * re-render). Cards statement / Budget used to land on the page underneath.
 */

import React, { useState } from 'react';
import { Pressable } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { overlayExitDuration } from '@/ui/motion/tokens';

import { useReopenSheetAfterManageGear } from '../useReopenSheetAfterManageGear';

type FocusEntry = {
  run: () => void;
  cleanup?: () => void;
};

type FocusBus = {
  focused: boolean;
  entries: FocusEntry[];
};

function getBus(): FocusBus {
  return (globalThis as unknown as { __EM_FOCUS_EFFECT_BUS: FocusBus })
    .__EM_FOCUS_EFFECT_BUS;
}

jest.mock('expo-router', () => {
  const React = require('react');
  return {
    useFocusEffect: (cb: () => void | (() => void)) => {
      React.useEffect(() => {
        const bus = (
          globalThis as unknown as { __EM_FOCUS_EFFECT_BUS: FocusBus }
        ).__EM_FOCUS_EFFECT_BUS;
        const entry: FocusEntry = {
          run: () => {
            const result = cb();
            if (typeof result === 'function') entry.cleanup = result;
          },
        };
        bus.entries.push(entry);
        if (bus.focused) entry.run();
        return () => {
          entry.cleanup?.();
          bus.entries = bus.entries.filter((item) => item !== entry);
        };
      }, [cb]);
    },
  };
});

function Host({ onReopen }: { onReopen: () => void }) {
  const [, setTick] = useState(0);
  const { pressSheetGear } = useReopenSheetAfterManageGear(
    () => onReopen(),
    () => setTick((n) => n + 1),
  );
  return (
    <Pressable
      testID="open-txn"
      onPress={() => pressSheetGear(() => {})}
    />
  );
}

describe('useReopenSheetAfterManageGear', () => {
  beforeEach(() => {
    (globalThis as unknown as { __EM_FOCUS_EFFECT_BUS: FocusBus }).__EM_FOCUS_EFFECT_BUS =
      { focused: true, entries: [] };
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('reopens on Back even when openSheet is a new function after close', () => {
    const reopen = jest.fn();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<Host onReopen={reopen} />);
    });

    act(() => {
      tree!.root.findByProps({ testID: 'open-txn' }).props.onPress();
    });

    const bus = getBus();
    act(() => {
      bus.focused = false;
      for (const entry of [...bus.entries]) {
        entry.cleanup?.();
        entry.cleanup = undefined;
      }
    });
    act(() => {
      bus.focused = true;
      for (const entry of [...bus.entries]) {
        entry.run();
      }
    });
    act(() => {
      jest.advanceTimersByTime(overlayExitDuration);
    });

    expect(reopen).toHaveBeenCalledTimes(1);
  });
});
