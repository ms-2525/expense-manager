/**
 * Card-reminder overlay Save must be FormFooter (shared lock), not homemade
 * Buttons, and must ask Android for exact alarms per `shouldAskCardExactAlarm`.
 */

import React from 'react';
import { Platform } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { FormFooter } from '@/ui/components/formFooterStyles';
import { selectSheetStyles } from '@/ui/components/selectSheetStyles';
import { useCardPaymentReminderChrome } from '@/ui/cards/useCardPaymentReminderChrome';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

jest.mock('@/ui/components/CenteredOverlay', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    CenteredOverlay: ({
      children,
      footer,
      bodyStyle,
    }: {
      children: React.ReactNode;
      footer?: React.ReactNode;
      bodyStyle?: unknown;
    }) => (
      <View testID="reminder-overlay" accessibilityLabel={JSON.stringify(bodyStyle)}>
        {children}
        {footer}
      </View>
    ),
  };
});

jest.mock('@/storage/local', () => ({
  openAppDatabase: jest.fn(async () => ({})),
  getUserProfile: jest.fn(async () => null),
  updateCardPaymentReminderPrefs: jest.fn(async () => undefined),
}));

jest.mock('@/storage/prefs/cardExactAlarmAsk', () => ({
  hasCardExactAlarmBeenAsked: jest.fn(async () => false),
  markCardExactAlarmAsked: jest.fn(async () => undefined),
}));

jest.mock('@/application/cards/syncCardPaymentReminderSchedule', () => ({
  syncCardPaymentReminderSchedule: jest.fn(),
}));

jest.mock('@/capture', () => ({
  checkNotificationPermission: jest.fn(async () => true),
  requestNotificationPermission: jest.fn(async () => true),
  requestExactAlarmPermission: jest.fn(async () => undefined),
}));

jest.mock('@/ui/components/TimeField', () => ({
  TimeField: () => null,
}));

const storage = jest.requireMock('@/storage/local') as {
  getUserProfile: jest.Mock;
};
const exactAsk = jest.requireMock('@/storage/prefs/cardExactAlarmAsk') as {
  hasCardExactAlarmBeenAsked: jest.Mock;
  markCardExactAlarmAsked: jest.Mock;
};
const capture = jest.requireMock('@/capture') as {
  requestExactAlarmPermission: jest.Mock;
};

const ENABLED_PROFILE = {
  cardPaymentReminderEnabled: true,
  cardPaymentReminderTimeHm: '09:00',
  timeDisplayFormat: '24h',
};

function Harness() {
  const { dialog } = useCardPaymentReminderChrome({ userId: 'user-1' });
  return <>{dialog}</>;
}

async function renderChrome(): Promise<renderer.ReactTestRenderer> {
  let tree: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(<Harness />);
  });
  await act(async () => {});
  return tree!;
}

function footerOf(tree: renderer.ReactTestRenderer) {
  return tree.root.findAllByType(FormFooter)[0]!;
}

async function save(tree: renderer.ReactTestRenderer) {
  await act(async () => {
    await footerOf(tree).props.onSave();
  });
}

describe('useCardPaymentReminderChrome', () => {
  const os = Platform.OS;

  beforeEach(() => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' });
    jest.clearAllMocks();
    storage.getUserProfile.mockResolvedValue(null);
    exactAsk.hasCardExactAlarmBeenAsked.mockResolvedValue(false);
  });

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: os });
  });

  it('puts overlay Save/Cancel on FormFooter with safeArea false', async () => {
    const tree = await renderChrome();

    const footers = tree.root.findAllByType(FormFooter);
    expect(footers).toHaveLength(1);
    expect(footers[0]!.props.safeArea).toBe(false);
    expect(typeof footers[0]!.props.onSave).toBe('function');
    expect(typeof footers[0]!.props.onCancel).toBe('function');

    const overlay = tree.root.findByProps({ testID: 'reminder-overlay' });
    expect(JSON.parse(overlay.props.accessibilityLabel)).toEqual(
      selectSheetStyles.sheet,
    );
  });

  it('asks exact alarms once when the bell was already On (pre-update install)', async () => {
    storage.getUserProfile.mockResolvedValue(ENABLED_PROFILE);
    const tree = await renderChrome();

    await save(tree);

    expect(capture.requestExactAlarmPermission).toHaveBeenCalledTimes(1);
    expect(exactAsk.markCardExactAlarmAsked).toHaveBeenCalledTimes(1);
  });

  it('does not re-ask when this install was already asked', async () => {
    storage.getUserProfile.mockResolvedValue(ENABLED_PROFILE);
    exactAsk.hasCardExactAlarmBeenAsked.mockResolvedValue(true);
    const tree = await renderChrome();

    await save(tree);

    expect(capture.requestExactAlarmPermission).not.toHaveBeenCalled();
  });

  it('does not ask while the bell is Off', async () => {
    storage.getUserProfile.mockResolvedValue({
      ...ENABLED_PROFILE,
      cardPaymentReminderEnabled: false,
    });
    const tree = await renderChrome();

    await save(tree);

    expect(capture.requestExactAlarmPermission).not.toHaveBeenCalled();
    expect(exactAsk.markCardExactAlarmAsked).not.toHaveBeenCalled();
  });
});
