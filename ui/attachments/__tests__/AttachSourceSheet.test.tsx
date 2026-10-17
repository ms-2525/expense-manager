import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { AttachSourceSheet } from '../AttachSourceSheet';

jest.mock('@/ui/components/CenteredOverlay', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    CenteredOverlay: ({ children }: { children: React.ReactNode }) => (
      <View>{children}</View>
    ),
  };
});

jest.mock('@/ui/motion/afterOverlayExit', () => ({
  afterOverlayExit: jest.fn((next: () => void) => {
    next();
    return () => {};
  }),
}));

const motion = jest.requireMock('@/ui/motion/afterOverlayExit') as {
  afterOverlayExit: jest.Mock;
};

describe('AttachSourceSheet', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    motion.afterOverlayExit.mockImplementation((next: () => void) => {
      next();
      return () => {};
    });
  });

  it('keeps Camera / Gallery / Files on the shared option sheet', async () => {
    const onSelect = jest.fn(async () => undefined);
    let tree: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <AttachSourceSheet
          visible
          onDismiss={() => {}}
          onSelect={onSelect}
        />,
      );
    });
    expect(tree!.root.findByProps({ children: 'Attach' })).toBeTruthy();
    const gallery = tree!.root.find(
      (node) =>
        node.props.accessibilityRole === 'button' &&
        node.props.accessibilityLabel === 'Gallery',
    );
    await act(async () => {
      gallery.props.onPress();
      await Promise.resolve();
    });
    expect(onSelect).toHaveBeenCalledWith('gallery');
  });

  it('unmounts the sheet before the camera, gallery, or files screen opens', async () => {
    let releaseExit!: () => void;
    let releasePick!: () => void;
    motion.afterOverlayExit.mockImplementation((next: () => void) => {
      releaseExit = next;
      return () => {};
    });
    const onSelect = jest.fn(
      () =>
        new Promise<void>((resolve) => {
          releasePick = resolve;
        }),
    );
    let tree: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <AttachSourceSheet
          visible
          onDismiss={() => {}}
          onSelect={onSelect}
        />,
      );
    });
    const camera = tree!.root.find(
      (node) =>
        node.props.accessibilityRole === 'button' &&
        node.props.accessibilityLabel === 'Camera',
    );

    await act(async () => {
      camera.props.onPress();
      await Promise.resolve();
    });

    expect(tree!.root.findAllByProps({ children: 'Attach' })).toHaveLength(0);
    expect(onSelect).not.toHaveBeenCalled();

    await act(async () => {
      releaseExit();
      await Promise.resolve();
    });

    expect(onSelect).toHaveBeenCalledWith('camera');
    expect(tree!.root.findAllByProps({ children: 'Attach' })).toHaveLength(0);

    await act(async () => {
      releasePick();
      await Promise.resolve();
    });
  });
});
