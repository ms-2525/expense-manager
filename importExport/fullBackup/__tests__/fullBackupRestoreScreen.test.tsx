import React from 'react';
import { Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import FullBackupRestoreScreen from '@/app/settings/full-backup-restore';

jest.mock('expo-document-picker', () => ({
  getDocumentAsync: jest.fn(async () => ({
    canceled: false,
    assets: [{ uri: 'file:///backup.embackup', name: 'backup.embackup' }],
  })),
}));

jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: jest.fn(), back: jest.fn() }),
}));

jest.mock('@/storage/mode/DataModeContext', () => ({
  useDataMode: () => ({ userId: 'user-1' }),
}));

jest.mock('@/storage/local', () => ({
  openAppDatabase: jest.fn(async () => ({ id: 'db' })),
  getUserProfile: jest.fn(),
  ensureSmsHelperStore: jest.fn(async () => undefined),
  SCHEMA_VERSION: 38,
}));

jest.mock('@/importExport/fullBackup', () => ({
  buildBackupSummary: jest.fn(),
  buildBackupSummaryFromFile: jest.fn(),
  clearAttachmentFilesAfterRestore: jest.fn(async () => undefined),
  commitRestore: jest.fn(),
  fullBackupAttachmentWipeFailCopy: () => 'old photos note',
  liveFeatureWipeWarnings: jest.fn(() => []),
  parseBackupFile: jest.fn(() => ({ ok: true, file: { tables: {} } })),
  readBackupFile: jest.fn(async () => '{}'),
  refreshLiveChromeAfterRestore: jest.fn(async () => undefined),
  validateBackupForRestore: jest.fn(() => ({ ok: true })),
}));

jest.mock('@/importExport/attachments', () => ({
  shouldOfferRestoreAttachmentsZip: (count: number) => count > 0,
  pickAndImportAttachmentsZip: jest.fn(),
}));

jest.mock('@/ui/cards/CardPaymentReminderProvider', () => ({
  useCardPaymentReminderSync: () => ({
    refreshSchedule: jest.fn(async () => undefined),
  }),
}));

jest.mock('@/ui/pin/PinLockProvider', () => ({
  usePinLockOptional: () => ({
    pinEnabled: false,
    refreshPinStatus: jest.fn(async () => undefined),
  }),
}));

jest.mock('@/ui/sms/SmsProvider', () => ({
  useSmsOptional: () => ({
    refreshFeatureToggles: jest.fn(async () => undefined),
    refreshCatchUp: jest.fn(async () => undefined),
  }),
}));

jest.mock('@/ui/components/Screen', () => {
  const ReactLib = require('react');
  const { View } = require('react-native');
  return {
    Screen: ({ children }: { children: React.ReactNode }) =>
      ReactLib.createElement(View, null, children),
  };
});

jest.mock('@/ui/components/Button', () => {
  const ReactLib = require('react');
  const { Pressable, Text: RNText } = require('react-native');
  return {
    Button: ({
      label,
      onPress,
      disabled,
    }: {
      label: string;
      onPress: () => void;
      disabled?: boolean;
    }) =>
      ReactLib.createElement(
        Pressable,
        { accessibilityLabel: label, onPress, disabled },
        ReactLib.createElement(RNText, null, label),
      ),
  };
});

jest.mock('@/ui/components/WarningDialog', () => {
  const ReactLib = require('react');
  const { Pressable, Text: RNText, View } = require('react-native');
  return {
    WarningDialog: ({
      visible,
      title,
      message,
      confirmLabel,
      cancelLabel,
      onConfirm,
      onCancel,
    }: {
      visible: boolean;
      title: string;
      message: string;
      confirmLabel?: string;
      cancelLabel?: string;
      onConfirm?: () => void;
      onCancel?: () => void;
    }) =>
      visible
        ? ReactLib.createElement(
            View,
            null,
            ReactLib.createElement(RNText, null, title),
            ReactLib.createElement(RNText, null, message),
            confirmLabel
              ? ReactLib.createElement(
                  Pressable,
                  { accessibilityLabel: confirmLabel, onPress: onConfirm },
                  ReactLib.createElement(RNText, null, confirmLabel),
                )
              : null,
            cancelLabel
              ? ReactLib.createElement(
                  Pressable,
                  { accessibilityLabel: cancelLabel, onPress: onCancel },
                  ReactLib.createElement(RNText, null, cancelLabel),
                )
              : null,
          )
        : null,
  };
});

jest.mock('@/ui/components/FullBackupSummaryTables', () => {
  const ReactLib = require('react');
  const { Text: RNText } = require('react-native');
  return {
    FullBackupSummaryTables: ({
      counts,
      amountDisplayFormat,
    }: {
      counts: { attachments: number };
      amountDisplayFormat: string;
    }) =>
      ReactLib.createElement(
        RNText,
        null,
        `format:${amountDisplayFormat}:att:${counts.attachments}`,
      ),
    AttachmentsZipTip: () => null,
  };
});

jest.mock('@/ui/components/OutcomeFailedStep', () => {
  const ReactLib = require('react');
  const { Text: RNText } = require('react-native');
  return {
    OutcomeFailedStep: ({
      title,
      message,
      detail,
    }: {
      title: string;
      message: string;
      detail?: string | null;
    }) =>
      ReactLib.createElement(
        RNText,
        null,
        `${title}\n${message}\n${detail ?? ''}`,
      ),
  };
});

jest.mock('@/ui/components/useOutcomeHeaderWash', () => ({
  useOutcomeHeaderWash: () => undefined,
}));

jest.mock('@/ui/components/LoadingSpinner', () => ({
  LoadingSpinner: () => null,
}));

jest.mock('@/ui/components/dialogActionPaint', () => ({
  confirmPaint: () => ({}),
}));

jest.mock('@/ui/presentation/outcomePaint', () => ({
  outcomeTitleColor: () => '#000',
  outcomeWash: () => undefined,
}));

jest.mock('@/ui/motion/useHideOverlayForSystemScreen', () => ({
  useHideOverlayForSystemScreen: () => ({
    away: false,
    busy: false,
    showAgain: () => false,
    runAway: async (task: (stillCurrent: () => boolean) => Promise<void>) => {
      await task(() => true);
    },
  }),
}));

jest.mock('@/ui/attachments/useAttachmentsZipImportConfirm', () => ({
  useAttachmentsZipImportConfirm: () => ({
    confirmImport: jest.fn(async () => true),
    importDialog: null,
  }),
}));

jest.mock('@/ui/attachments/useAttachmentsZipOverwriteConfirm', () => ({
  useAttachmentsZipOverwriteConfirm: () => ({
    confirmOverwrite: jest.fn(async () => true),
    overwriteDialog: null,
  }),
}));

const storageLocal = jest.requireMock('@/storage/local') as {
  getUserProfile: jest.Mock;
};
const fullBackup = jest.requireMock('@/importExport/fullBackup') as {
  buildBackupSummary: jest.Mock;
  buildBackupSummaryFromFile: jest.Mock;
  commitRestore: jest.Mock;
  refreshLiveChromeAfterRestore: jest.Mock;
};
const attachments = jest.requireMock('@/importExport/attachments') as {
  pickAndImportAttachmentsZip: jest.Mock;
};

function countsFixture(attachmentsCount: number) {
  return {
    masters: {
      accounts: 1,
      accountTypes: 0,
      categories: 0,
      subcategories: 0,
      payees: 0,
      paymentModes: 0,
      tags: 0,
      cashbackRates: 0,
      recurringTemplates: 0,
    },
    transactions: { income: 0, expense: 1, transfer: 0, total: 1 },
    attachments: attachmentsCount,
    attachmentsBytes: 0,
    budgets: 0,
    billTrackers: 0,
    accountNotes: 0,
    smsFingerprints: 0,
    smsMappings: 0,
    payeeAliases: 0,
    cashbackCapRules: 0,
    bankCheckDays: 0,
    transactionAttachments: attachmentsCount,
    accountNoteAttachments: 0,
    billTrackerNoteAttachments: 0,
    smsSyncState: 0,
    masterScopeSettings: 0,
    smsAccountKeywords: 0,
    recurringTemplateTags: 0,
    transactionTags: 0,
    billTrackerCycles: 0,
    billTrackerPayments: 0,
    billTrackerNotes: 0,
    cashbackCapRuleRates: 0,
    cashbackCapPeriodOverrides: 0,
  };
}

async function flush(times = 8) {
  await act(async () => {
    for (let i = 0; i < times; i++) await Promise.resolve();
  });
}

function press(tree: renderer.ReactTestRenderer, label: string) {
  const node = tree.root.find(
    (n) =>
      n.props.accessibilityLabel === label &&
      typeof n.props.onPress === 'function',
  );
  return act(async () => {
    node.props.onPress();
    for (let i = 0; i < 8; i++) await Promise.resolve();
  });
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

async function mountAndRestore(attachmentsCount: number) {
  fullBackup.buildBackupSummaryFromFile.mockReturnValue(
    countsFixture(attachmentsCount),
  );
  fullBackup.buildBackupSummary.mockResolvedValue(countsFixture(0));
  storageLocal.getUserProfile
    .mockResolvedValueOnce({ amountDisplayFormat: 'indian' })
    .mockResolvedValue({ amountDisplayFormat: 'western' });

  let tree!: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(<FullBackupRestoreScreen />);
  });
  await flush();
  await press(tree, 'Choose backup file');
  await press(tree, 'Replace all data');
  await press(tree, 'Replace');
  return tree;
}

describe('FullBackupRestoreScreen after commit', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    fullBackup.commitRestore.mockResolvedValue({
      ledgerRestored: true,
      modeGateSynced: true,
      foreignKeysRestored: true,
    });
    fullBackup.refreshLiveChromeAfterRestore.mockResolvedValue(undefined);
  });

  it('shows restored format, FK warning note, and stays success if chrome refresh throws', async () => {
    fullBackup.commitRestore.mockResolvedValue({
      ledgerRestored: true,
      modeGateSynced: true,
      foreignKeysRestored: false,
    });
    fullBackup.refreshLiveChromeAfterRestore.mockRejectedValue(
      new Error('chrome broke'),
    );

    const tree = await mountAndRestore(0);
    const text = allText(tree);
    expect(text).toContain('Restore complete');
    expect(text).toContain('format:western:att:0');
    expect(text).toContain('database checks could not be turned back on');
    expect(text).not.toContain('Restore failed');
    expect(text).not.toContain('Your ledger was not changed');
  });

  it('hides the zip offer before showing a notice when zip restore fails', async () => {
    attachments.pickAndImportAttachmentsZip.mockRejectedValue(new Error(''));

    const tree = await mountAndRestore(1);
    expect(allText(tree)).toContain('Restore photos now?');

    await press(tree, 'Choose attachments zip');
    const text = allText(tree);
    expect(text).toContain('Attachments zip failed');
    expect(text).toContain('The ledger is still restored');
    expect(text).not.toContain('Restore photos now?');
  });
});
