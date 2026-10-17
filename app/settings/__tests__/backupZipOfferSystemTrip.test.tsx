/**
 * “Also save the photos?” must leave the screen before the zip share sheet.
 * Back from that sheet must not flash a hidden question.
 */

import React from 'react';
import renderer, { act } from 'react-test-renderer';

import FullBackupCreateScreen from '@/app/settings/full-backup-create';

jest.mock('@/ui/components/Screen', () => {
  const ReactLib = require('react');
  const { View } = require('react-native');
  return {
    Screen: ({ children }: { children: React.ReactNode }) =>
      ReactLib.createElement(View, null, children),
  };
});

jest.mock('expo-router', () => ({
  useRouter: () => ({ back: jest.fn(), replace: jest.fn() }),
  useFocusEffect: (effect: () => void) => {
    const ReactLib = require('react');
    ReactLib.useEffect(() => {
      effect();
    }, [effect]);
  },
}));

jest.mock('@/storage/mode/DataModeContext', () => ({
  useDataMode: () => ({ userId: 'user-1' }),
}));

jest.mock('@/ui/hooks/useNoticeDialog', () => ({
  useNoticeDialog: () => ({
    showError: jest.fn(),
    showNotice: jest.fn(),
    noticeDialog: null,
  }),
}));

jest.mock('@/ui/components/FullBackupSummaryTables', () => ({
  FullBackupSummaryTables: () => null,
  AttachmentsZipTip: () => null,
}));

jest.mock('@/ui/components/WarningDialog', () => {
  const ReactLib = require('react');
  const { Pressable, Text, View } = require('react-native');
  return {
    WarningDialog: ({
      visible,
      title,
      confirmLabel,
      onConfirm,
    }: {
      visible: boolean;
      title: string;
      confirmLabel: string;
      onConfirm: () => void;
    }) =>
      visible ? (
        <View>
          <Text>{title}</Text>
          <Pressable accessibilityLabel={confirmLabel} onPress={onConfirm} />
        </View>
      ) : null,
  };
});

jest.mock('@/ui/motion/afterOverlayExit', () => ({
  afterOverlayExit: jest.fn((next: () => void) => {
    next();
    return () => {};
  }),
}));

jest.mock('@/storage/local', () => ({
  openAppDatabase: jest.fn(async () => ({})),
  getUserProfile: jest.fn(async () => null),
}));

jest.mock('@/importExport/fullBackup', () => ({
  buildBackupFileName: () => 'WM$G-backup.embackup',
  buildBackupSummary: jest.fn(async () => ({ attachments: 1 })),
  cacheBackupFileUri: () => 'file:///backup.embackup',
  serializeBackup: jest.fn(async () => ({ counts: { attachments: 1 } })),
  stringifyBackup: () => '{}',
  writeBackupFile: jest.fn(async () => undefined),
}));

jest.mock('@/importExport/shareCacheFile', () => ({
  shareCacheFileThenDelete: jest.fn(async () => 'shared'),
}));

jest.mock('@/importExport/attachments', () => ({
  countPresentAttachmentFiles: jest.fn(async () => 1),
  shouldOfferCreateAttachmentsZip: (present: number) => present > 0,
  exportAndSharePresentAttachments: jest.fn(async () => ({ status: 'shared' })),
}));

const motion = jest.requireMock('@/ui/motion/afterOverlayExit') as {
  afterOverlayExit: jest.Mock;
};
const attachments = jest.requireMock('@/importExport/attachments') as {
  exportAndSharePresentAttachments: jest.Mock;
};

function question(tree: renderer.ReactTestRenderer) {
  return tree.root.findAll(
    (node) => node.props.children === 'Also save the photos?',
  );
}

describe('backup photo question and the zip share sheet', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    motion.afterOverlayExit.mockImplementation((next: () => void) => {
      next();
      return () => {};
    });
    attachments.exportAndSharePresentAttachments.mockResolvedValue({
      status: 'shared',
    });
  });

  it('hides the question before the zip share starts and keeps it closed after', async () => {
    let releaseExit!: () => void;
    let releaseShare!: () => void;
    motion.afterOverlayExit.mockImplementation((next: () => void) => {
      releaseExit = next;
      return () => {};
    });
    attachments.exportAndSharePresentAttachments.mockImplementation(
      () =>
        new Promise((resolve) => {
          releaseShare = () => resolve({ status: 'shared' });
        }),
    );

    let tree: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<FullBackupCreateScreen />);
      await Promise.resolve();
    });

    const shareBooks = tree!.root.find(
      (node) => node.props.label === 'Create & share',
    );
    await act(async () => {
      shareBooks.props.onPress();
      await Promise.resolve();
    });
    expect(question(tree!).length).toBeGreaterThan(0);

    const shareZip = tree!.root.find(
      (node) => node.props.accessibilityLabel === 'Share attachments zip',
    );
    await act(async () => {
      shareZip.props.onPress();
      await Promise.resolve();
    });

    expect(question(tree!)).toHaveLength(0);
    expect(attachments.exportAndSharePresentAttachments).not.toHaveBeenCalled();

    await act(async () => {
      releaseExit();
      await Promise.resolve();
    });
    expect(attachments.exportAndSharePresentAttachments).toHaveBeenCalledTimes(1);
    expect(question(tree!)).toHaveLength(0);

    await act(async () => {
      releaseShare();
      await Promise.resolve();
    });
    expect(question(tree!)).toHaveLength(0);
  });
});
