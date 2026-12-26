/**
 * Backup & Restore → Full Export card: one tap runs the Full ZIP export,
 * locks double-taps, shows Building… while running, and surfaces notices.
 */

import React from 'react';
import { Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import BackupRestoreScreen from '@/app/settings/backup-restore';
import { exportAndShareFullZip } from '@/importExport/fullZipExport';
import { openAppDatabase } from '@/storage/local';

jest.mock('@/ui/components/Screen', () => {
  const ReactLib = require('react');
  const { View } = require('react-native');
  return {
    Screen: ({ children }: { children: React.ReactNode }) =>
      ReactLib.createElement(View, null, children),
  };
});

jest.mock('@/ui/components/GradientSurface', () => {
  const ReactLib = require('react');
  const { View } = require('react-native');
  return {
    GradientSurface: ({
      children,
      ...rest
    }: {
      children: React.ReactNode;
      [key: string]: unknown;
    }) => ReactLib.createElement(View, rest, children),
  };
});

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), back: jest.fn() }),
}));

jest.mock('@/storage/mode/DataModeContext', () => ({
  useDataMode: () => ({ userId: 'user-1' }),
}));

jest.mock('@/ui/hooks/useNoticeDialog', () => {
  const showError = jest.fn();
  const showNotice = jest.fn();
  return {
    __noticeMock: { showError, showNotice },
    useNoticeDialog: () => ({
      showError,
      showNotice,
      noticeDialog: null,
    }),
  };
});

jest.mock('@/storage/local', () => ({
  openAppDatabase: jest.fn(async () => ({ id: 'db' })),
}));

jest.mock('@/importExport/fullZipExport', () => ({
  exportAndShareFullZip: jest.fn(),
}));

const exportMock = exportAndShareFullZip as jest.Mock;
const openDbMock = openAppDatabase as jest.Mock;
const noticeMock = (
  jest.requireMock('@/ui/hooks/useNoticeDialog') as {
    __noticeMock: { showError: jest.Mock; showNotice: jest.Mock };
  }
).__noticeMock;

function isFullZipRow(node: renderer.ReactTestInstance): boolean {
  return (
    typeof node.props.accessibilityLabel === 'string' &&
    node.props.accessibilityLabel.startsWith('Full ZIP Export')
  );
}

function fullZipPressable(
  tree: renderer.ReactTestRenderer,
): renderer.ReactTestInstance | undefined {
  return tree.root.findAll(
    (node) => isFullZipRow(node) && typeof node.props.onPress === 'function',
  )[0];
}

function allText(tree: renderer.ReactTestRenderer): string {
  return tree.root
    .findAllByType(Text)
    .map((node) => {
      const children = node.props.children;
      if (typeof children === 'string' || typeof children === 'number') {
        return String(children);
      }
      if (Array.isArray(children)) {
        return children
          .filter((part) => typeof part === 'string')
          .join('');
      }
      return '';
    })
    .join('\n');
}

async function mount() {
  let tree: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(<BackupRestoreScreen />);
  });
  return tree!;
}

describe('BackupRestoreScreen Full ZIP Export', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    openDbMock.mockResolvedValue({ id: 'db' });
  });

  it('runs once on rapid double-tap, shows Building…, then clears', async () => {
    let resolveExport!: (value: {
      status: 'shared';
      fileName: string;
      attachmentCount: number;
    }) => void;
    exportMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveExport = resolve;
        }),
    );
    const tree = await mount();

    await act(async () => {
      fullZipPressable(tree)!.props.onPress();
      fullZipPressable(tree)!.props.onPress();
      await Promise.resolve();
    });

    expect(exportMock).toHaveBeenCalledTimes(1);
    expect(exportMock).toHaveBeenCalledWith({ id: 'db' }, 'user-1');
    expect(allText(tree)).toContain('Building…');
    expect(fullZipPressable(tree)).toBeUndefined();

    await act(async () => {
      resolveExport({
        status: 'shared',
        fileName: 'WM$G-full-export-2026-12-26_13-33.zip',
        attachmentCount: 0,
      });
      await Promise.resolve();
    });

    expect(allText(tree)).not.toContain('Building…');
    expect(fullZipPressable(tree)).toBeTruthy();
    expect(noticeMock.showNotice).not.toHaveBeenCalled();
    expect(noticeMock.showError).not.toHaveBeenCalled();
  });

  it('shows the saved filename notice when sharing is unavailable', async () => {
    exportMock.mockResolvedValue({
      status: 'saved',
      fileName: 'WM$G-full-export-2026-12-26_13-33.zip',
      attachmentCount: 0,
    });
    const tree = await mount();

    await act(async () => {
      fullZipPressable(tree)!.props.onPress();
      await Promise.resolve();
    });

    expect(noticeMock.showNotice).toHaveBeenCalledWith(
      'Full ZIP ready',
      expect.stringContaining('WM$G-full-export-2026-12-26_13-33.zip'),
    );
    expect(noticeMock.showError).not.toHaveBeenCalled();
  });

  it('shows an error notice and unlocks after failure', async () => {
    const failure = new Error('disk full');
    exportMock.mockRejectedValue(failure);
    const tree = await mount();

    await act(async () => {
      fullZipPressable(tree)!.props.onPress();
      await Promise.resolve();
    });

    expect(noticeMock.showError).toHaveBeenCalledWith(
      'Full ZIP export failed',
      failure,
      'Could not create the ZIP file.',
    );
    expect(allText(tree)).not.toContain('Building…');
    expect(fullZipPressable(tree)).toBeTruthy();
  });
});
