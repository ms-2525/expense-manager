import React from 'react';
import renderer, { act } from 'react-test-renderer';

import type { ZoomableRef } from '@likashefqet/react-native-image-zoom';

import {
  applyPhotoZoom,
  AttachmentFullscreen,
  type AttachmentViewerModel,
} from '@/ui/attachments/AttachmentFullscreen';
import { openAttachmentWithSystemApp } from '@/ui/attachments/openAttachment';
import { shareAttachmentFile } from '@/ui/attachments/shareAttachment';

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

jest.mock('react-native-gesture-handler', () => ({
  GestureHandlerRootView: 'GestureHandlerRootView',
  Pressable: 'GHPressable',
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

jest.mock('@/ui/attachments/openAttachment', () => ({
  openAttachmentWithSystemApp: jest.fn(() => Promise.resolve()),
}));

jest.mock('@/ui/attachments/shareAttachment', () => ({
  shareAttachmentFile: jest.fn(() => Promise.resolve()),
}));

jest.mock('@/ui/motion/afterOverlayExit', () => ({
  afterOverlayExit: jest.fn((next: () => void) => {
    next();
    return () => {};
  }),
}));

const mockZoom = jest.fn();
const mockReset = jest.fn();
let mockScale = 1;

jest.mock('@likashefqet/react-native-image-zoom', () => {
  const ReactLib = require('react');
  const { View } = require('react-native');
  return {
    Zoomable: ReactLib.forwardRef(function ZoomableMock(
      props: { children?: React.ReactNode },
      ref: React.Ref<ZoomableRef>,
    ) {
      ReactLib.useImperativeHandle(ref, () => ({
        reset: mockReset,
        zoom: mockZoom,
        getInfo: () => ({
          container: { width: 100, height: 100, center: { x: 50, y: 50 } },
          scaledSize: { width: 100, height: 100 },
          visibleArea: { x: 0, y: 0, width: 100, height: 100 },
          transformations: { translateX: 0, translateY: 0, scale: mockScale },
        }),
      }));
      return ReactLib.createElement(View, null, props.children);
    }),
  };
});

function photoItem(
  overrides: Partial<AttachmentViewerModel> = {},
): AttachmentViewerModel {
  return {
    id: 'att-1',
    originalFilename: 'receipt.jpg',
    contentType: 'image/jpeg',
    localUri: 'file:///receipt.jpg',
    bytesPresent: true,
    ...overrides,
  };
}

function button(
  tree: renderer.ReactTestRenderer,
  label: string,
) {
  return tree.root.find(
    (node) =>
      node.props.accessibilityRole === 'button' &&
      node.props.accessibilityLabel === label,
  );
}

function hasButton(tree: renderer.ReactTestRenderer, label: string): boolean {
  return (
    tree.root.findAll(
      (node) =>
        node.props.accessibilityRole === 'button' &&
        node.props.accessibilityLabel === label,
    ).length > 0
  );
}

function renderViewer(item: AttachmentViewerModel) {
  let tree: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <AttachmentFullscreen
        visible
        item={item}
        context="detail"
        planTier="subscribed"
        onClose={() => {}}
      />,
    );
  });
  return tree!;
}

describe('applyPhotoZoom', () => {
  function handle(scale: number): ZoomableRef {
    return {
      reset: mockReset,
      zoom: mockZoom,
      getInfo: () => ({
        container: { width: 100, height: 100, center: { x: 50, y: 50 } },
        scaledSize: { width: 100, height: 100 },
        visibleArea: { x: 0, y: 0, width: 100, height: 100 },
        transformations: { translateX: 0, translateY: 0, scale },
      }),
    };
  }

  beforeEach(() => {
    mockZoom.mockReset();
    mockReset.mockReset();
  });

  it('zooms in from rest toward the container center', () => {
    applyPhotoZoom(handle(1), 'in');
    expect(mockZoom).toHaveBeenCalledWith({ scale: 2, x: 50, y: 50 });
    expect(mockReset).not.toHaveBeenCalled();
  });

  it('resets when zooming out to 1×', () => {
    applyPhotoZoom(handle(2), 'out');
    expect(mockReset).toHaveBeenCalled();
    expect(mockZoom).not.toHaveBeenCalled();
  });

  it('skips when layout is not ready', () => {
    applyPhotoZoom(
      {
        reset: mockReset,
        zoom: mockZoom,
        getInfo: () => ({
          container: { width: 0, height: 0, center: { x: 0, y: 0 } },
          scaledSize: { width: 0, height: 0 },
          visibleArea: { x: 0, y: 0, width: 0, height: 0 },
          transformations: { translateX: 0, translateY: 0, scale: 1 },
        }),
      },
      'in',
    );
    expect(mockZoom).not.toHaveBeenCalled();
  });
});

const motion = jest.requireMock('@/ui/motion/afterOverlayExit') as {
  afterOverlayExit: jest.Mock;
};

describe('AttachmentFullscreen photo chrome', () => {
  beforeEach(() => {
    mockZoom.mockReset();
    mockReset.mockReset();
    mockScale = 1;
    (openAttachmentWithSystemApp as jest.Mock).mockReset();
    (openAttachmentWithSystemApp as jest.Mock).mockResolvedValue(undefined);
    (shareAttachmentFile as jest.Mock).mockReset();
    (shareAttachmentFile as jest.Mock).mockResolvedValue(undefined);
    motion.afterOverlayExit.mockImplementation((next: () => void) => {
      next();
      return () => {};
    });
  });

  it('shows top Open and floating − 100% + on a photo', () => {
    const tree = renderViewer(photoItem());
    expect(hasButton(tree, 'Open in system app')).toBe(true);
    expect(hasButton(tree, 'Zoom in')).toBe(true);
    expect(hasButton(tree, 'Zoom out')).toBe(true);
    expect(hasButton(tree, 'Reset zoom to 100%')).toBe(true);
    expect(tree.root.findByProps({ children: '100%' })).toBeTruthy();
  });

  it('opens the photo in the system app from the top button', async () => {
    const item = photoItem();
    const tree = renderViewer(item);
    await act(async () => {
      button(tree, 'Open in system app').props.onPress();
      await Promise.resolve();
    });
    expect(openAttachmentWithSystemApp).toHaveBeenCalledWith(item);
  });

  it('hides the viewer before Open and shows it again after the system app closes', async () => {
    let releaseExit!: () => void;
    let releaseOpen!: () => void;
    motion.afterOverlayExit.mockImplementation((next: () => void) => {
      releaseExit = next;
      return () => {};
    });
    (openAttachmentWithSystemApp as jest.Mock).mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          releaseOpen = resolve;
        }),
    );
    const tree = renderViewer(photoItem());

    await act(async () => {
      button(tree, 'Open in system app').props.onPress();
      await Promise.resolve();
    });

    expect(hasButton(tree, 'Open in system app')).toBe(false);
    expect(openAttachmentWithSystemApp).not.toHaveBeenCalled();

    await act(async () => {
      releaseExit();
      await Promise.resolve();
    });

    expect(openAttachmentWithSystemApp).toHaveBeenCalledTimes(1);
    expect(hasButton(tree, 'Open in system app')).toBe(false);

    await act(async () => {
      releaseOpen();
      await Promise.resolve();
    });

    expect(hasButton(tree, 'Open in system app')).toBe(true);
  });

  it('hides the viewer before Share and shows it again after the share sheet closes', async () => {
    let releaseExit!: () => void;
    let releaseShare!: () => void;
    motion.afterOverlayExit.mockImplementation((next: () => void) => {
      releaseExit = next;
      return () => {};
    });
    (shareAttachmentFile as jest.Mock).mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          releaseShare = resolve;
        }),
    );
    const tree = renderViewer(photoItem());

    await act(async () => {
      button(tree, 'Share').props.onPress();
      await Promise.resolve();
    });

    expect(hasButton(tree, 'Share')).toBe(false);
    expect(shareAttachmentFile).not.toHaveBeenCalled();

    await act(async () => {
      releaseExit();
      await Promise.resolve();
    });
    expect(shareAttachmentFile).toHaveBeenCalledTimes(1);

    await act(async () => {
      releaseShare();
      await Promise.resolve();
    });
    expect(hasButton(tree, 'Share')).toBe(true);
  });

  it('shows the viewer again and reports the error when Open fails', async () => {
    (openAttachmentWithSystemApp as jest.Mock).mockRejectedValueOnce(
      new Error('no app'),
    );
    const onError = jest.fn();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <AttachmentFullscreen
          visible
          item={photoItem()}
          context="detail"
          planTier="subscribed"
          onClose={() => {}}
          onError={onError}
        />,
      );
    });

    await act(async () => {
      button(tree!, 'Open in system app').props.onPress();
      await Promise.resolve();
    });

    expect(onError).toHaveBeenCalledWith('no app');
    expect(hasButton(tree!, 'Open in system app')).toBe(true);
  });

  it('zooms in from the floating + control', () => {
    const tree = renderViewer(photoItem());
    act(() => {
      button(tree, 'Zoom in').props.onPress();
    });
    expect(mockZoom).toHaveBeenCalledWith({ scale: 2, x: 50, y: 50 });
  });

  it('resets to 100% from the floating percent', () => {
    const tree = renderViewer(photoItem());
    mockReset.mockClear();
    act(() => {
      button(tree, 'Reset zoom to 100%').props.onPress();
    });
    expect(mockReset).toHaveBeenCalledTimes(1);
  });

  it('hides zoom on PDF and keeps Open', () => {
    const tree = renderViewer(
      photoItem({
        originalFilename: 'invoice.pdf',
        contentType: 'application/pdf',
      }),
    );
    expect(hasButton(tree, 'Open in system app')).toBe(true);
    expect(hasButton(tree, 'Zoom in')).toBe(false);
    expect(hasButton(tree, 'Zoom out')).toBe(false);
    expect(hasButton(tree, 'Reset zoom to 100%')).toBe(false);
  });

  it('hides Open and zoom when the file is missing', () => {
    const tree = renderViewer(photoItem({ bytesPresent: false }));
    expect(hasButton(tree, 'Open in system app')).toBe(false);
    expect(hasButton(tree, 'Zoom in')).toBe(false);
  });
});
