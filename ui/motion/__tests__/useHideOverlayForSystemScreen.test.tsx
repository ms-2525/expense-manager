/**
 * One trip for every popup that opens an Android system screen.
 * The popup unmounts, the shared exit clock runs, then the screen opens.
 * It comes back only after that promise settles. A second tap does not
 * start a second screen. The on-screen control can bring the popup back
 * while the screen is still open, and that late settle must not hide it.
 */

import React from 'react';
import { View } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { useHideOverlayForSystemScreen } from '@/ui/motion/useHideOverlayForSystemScreen';

jest.mock('@/ui/motion/afterOverlayExit', () => ({
  afterOverlayExit: jest.fn((next: () => void) => {
    next();
    return () => {};
  }),
}));

const motion = jest.requireMock('@/ui/motion/afterOverlayExit') as {
  afterOverlayExit: jest.Mock;
};

type Trip = ReturnType<typeof useHideOverlayForSystemScreen>;

function Popup() {
  return <View />;
}

function Harness({ tripRef }: { tripRef: React.MutableRefObject<Trip | null> }) {
  const trip = useHideOverlayForSystemScreen();
  tripRef.current = trip;
  if (trip.away) return null;
  return <Popup />;
}

describe('useHideOverlayForSystemScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    motion.afterOverlayExit.mockImplementation((next: () => void) => {
      next();
      return () => {};
    });
  });

  it('hides the popup before the system screen and shows it again after', async () => {
    let releaseExit!: () => void;
    let releaseTask!: () => void;
    const task = jest.fn(
      () =>
        new Promise<void>((resolve) => {
          releaseTask = resolve;
        }),
    );
    motion.afterOverlayExit.mockImplementation((next: () => void) => {
      releaseExit = next;
      return () => {};
    });

    const tripRef = { current: null as Trip | null };
    let tree: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<Harness tripRef={tripRef} />);
    });

    let pending!: Promise<void>;
    await act(async () => {
      pending = tripRef.current!.runAway(task);
      await Promise.resolve();
    });

    expect(tree!.root.findAllByType(Popup)).toHaveLength(0);
    expect(task).not.toHaveBeenCalled();

    await act(async () => {
      releaseExit();
      await Promise.resolve();
    });

    expect(task).toHaveBeenCalledTimes(1);
    expect(tree!.root.findAllByType(Popup)).toHaveLength(0);

    await act(async () => {
      releaseTask();
      await pending;
    });

    expect(tree!.root.findAllByType(Popup)).toHaveLength(1);
  });

  it('ignores a second trip while the first screen is still open', async () => {
    let releaseTask!: () => void;
    const task = jest.fn(
      () =>
        new Promise<void>((resolve) => {
          releaseTask = resolve;
        }),
    );
    const tripRef = { current: null as Trip | null };
    await act(async () => {
      renderer.create(<Harness tripRef={tripRef} />);
    });

    let pending!: Promise<void>;
    await act(async () => {
      pending = tripRef.current!.runAway(task);
      await tripRef.current!.runAway(jest.fn(async () => undefined));
      await Promise.resolve();
    });

    expect(task).toHaveBeenCalledTimes(1);

    await act(async () => {
      releaseTask();
      await pending;
    });
  });

  it('does not start the screen if the popup is brought back during the exit wait', async () => {
    let releaseExit!: () => void;
    const task = jest.fn(async () => undefined);
    motion.afterOverlayExit.mockImplementation((next: () => void) => {
      releaseExit = next;
      return () => {};
    });
    const tripRef = { current: null as Trip | null };
    let tree: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<Harness tripRef={tripRef} />);
    });

    await act(async () => {
      void tripRef.current!.runAway(task);
      await Promise.resolve();
    });
    expect(tree!.root.findAllByType(Popup)).toHaveLength(0);

    await act(async () => {
      tripRef.current!.showAgain();
    });
    expect(tree!.root.findAllByType(Popup)).toHaveLength(1);

    await act(async () => {
      releaseExit();
      await Promise.resolve();
    });
    expect(task).not.toHaveBeenCalled();
    expect(tree!.root.findAllByType(Popup)).toHaveLength(1);
  });

  it('keeps the popup up when it was brought back while the screen was open', async () => {
    let releaseTask!: () => void;
    let stillCurrentAtEnd = true;
    const task = jest.fn(
      (stillCurrent: () => boolean) =>
        new Promise<void>((resolve) => {
          releaseTask = () => {
            stillCurrentAtEnd = stillCurrent();
            resolve();
          };
        }),
    );
    const tripRef = { current: null as Trip | null };
    let tree: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<Harness tripRef={tripRef} />);
    });

    let pending!: Promise<void>;
    await act(async () => {
      pending = tripRef.current!.runAway(task);
      await Promise.resolve();
    });

    await act(async () => {
      tripRef.current!.showAgain();
    });
    expect(tree!.root.findAllByType(Popup)).toHaveLength(1);

    await act(async () => {
      releaseTask();
      await pending;
    });

    expect(stillCurrentAtEnd).toBe(false);
    expect(tree!.root.findAllByType(Popup)).toHaveLength(1);
  });

  it('does not call the screen after the popup unmounts during the exit wait', async () => {
    let releaseExit!: () => void;
    const task = jest.fn(async () => undefined);
    motion.afterOverlayExit.mockImplementation((next: () => void) => {
      releaseExit = next;
      return () => {};
    });
    const tripRef = { current: null as Trip | null };
    let tree: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<Harness tripRef={tripRef} />);
    });

    await act(async () => {
      void tripRef.current!.runAway(task);
      await Promise.resolve();
    });

    act(() => {
      tree!.unmount();
    });
    await act(async () => {
      releaseExit();
      await Promise.resolve();
    });

    expect(task).not.toHaveBeenCalled();
  });
});
