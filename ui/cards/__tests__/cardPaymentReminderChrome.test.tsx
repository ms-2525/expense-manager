/**
 * Card-reminder overlay Save must be FormFooter (shared lock), not homemade
 * Buttons, and must ask Android for exact alarms per `shouldAskCardExactAlarm`.
 */

import React from 'react';
import { Platform } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { FormFooter } from '@/ui/components/formFooterStyles';
import { Toggle } from '@/ui/components/Toggle';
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
      visible,
    }: {
      children: React.ReactNode;
      footer?: React.ReactNode;
      bodyStyle?: unknown;
      visible?: boolean;
    }) => (
      <View
        testID="reminder-overlay"
        accessibilityLabel={JSON.stringify(bodyStyle)}
        accessibilityState={{ expanded: visible }}
      >
        {children}
        {footer}
      </View>
    ),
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
  updateCardPaymentReminderPrefs: jest.Mock;
};
const exactAsk = jest.requireMock('@/storage/prefs/cardExactAlarmAsk') as {
  hasCardExactAlarmBeenAsked: jest.Mock;
  markCardExactAlarmAsked: jest.Mock;
};
const capture = jest.requireMock('@/capture') as {
  requestExactAlarmPermission: jest.Mock;
  requestNotificationPermission: jest.Mock;
  checkNotificationPermission: jest.Mock;
};
const motion = jest.requireMock('@/ui/motion/afterOverlayExit') as {
  afterOverlayExit: jest.Mock;
};

const ENABLED_PROFILE = {
  cardPaymentReminderEnabled: true,
  cardPaymentReminderTimeHm: '09:00',
  timeDisplayFormat: '24h',
};

function Harness() {
  const { headerButton, dialog } = useCardPaymentReminderChrome({
    userId: 'user-1',
  });
  return (
    <>
      {headerButton}
      {dialog}
    </>
  );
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
    motion.afterOverlayExit.mockImplementation((next: () => void) => {
      next();
      return () => {};
    });
    storage.getUserProfile.mockResolvedValue(null);
    exactAsk.hasCardExactAlarmBeenAsked.mockResolvedValue(false);
    capture.checkNotificationPermission.mockResolvedValue(true);
    capture.requestNotificationPermission.mockResolvedValue(true);
    capture.requestExactAlarmPermission.mockResolvedValue(undefined);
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

  it('takes the dialog off screen before exact-alarm settings and stays closed after Save', async () => {
    let releaseExit!: () => void;
    let releaseAlarm!: () => void;
    motion.afterOverlayExit.mockImplementation((next: () => void) => {
      releaseExit = next;
      return () => {};
    });
    capture.requestExactAlarmPermission.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          releaseAlarm = resolve;
        }),
    );
    storage.getUserProfile.mockResolvedValue(ENABLED_PROFILE);
    const tree = await renderChrome();

    let pending!: Promise<void>;
    await act(async () => {
      pending = footerOf(tree).props.onSave();
      await Promise.resolve();
    });

    expect(tree.root.findAllByType(FormFooter)).toHaveLength(0);
    expect(capture.requestExactAlarmPermission).not.toHaveBeenCalled();

    await act(async () => {
      releaseExit();
      await Promise.resolve();
    });

    expect(capture.requestExactAlarmPermission).toHaveBeenCalledTimes(1);
    expect(tree.root.findAllByType(FormFooter)).toHaveLength(0);

    await act(async () => {
      releaseAlarm();
      await pending;
    });

    const overlay = tree.root.findByProps({ testID: 'reminder-overlay' });
    expect(overlay.props.accessibilityState).toEqual({ expanded: false });
  });

  it('brings the dialog back from the bell while alarm settings are still open', async () => {
    let releaseExit!: () => void;
    let releaseAlarm!: () => void;
    motion.afterOverlayExit.mockImplementation((next: () => void) => {
      releaseExit = next;
      return () => {};
    });
    capture.requestExactAlarmPermission.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          releaseAlarm = resolve;
        }),
    );
    storage.getUserProfile.mockResolvedValue(ENABLED_PROFILE);
    const tree = await renderChrome();
    const bell = () =>
      tree.root.findByProps({ accessibilityLabel: 'Card payment reminder' });

    await act(async () => {
      bell().props.onPress();
    });

    let pending!: Promise<void>;
    await act(async () => {
      pending = footerOf(tree).props.onSave();
      await Promise.resolve();
    });
    expect(tree.root.findAllByType(FormFooter)).toHaveLength(0);

    await act(async () => {
      releaseExit();
      await Promise.resolve();
    });
    expect(capture.requestExactAlarmPermission).toHaveBeenCalledTimes(1);

    await act(async () => {
      bell().props.onPress();
    });
    expect(
      tree.root.findByProps({ testID: 'reminder-overlay' }).props
        .accessibilityState,
    ).toEqual({ expanded: true });

    await act(async () => {
      releaseAlarm();
      await pending;
    });
    expect(
      tree.root.findByProps({ testID: 'reminder-overlay' }).props
        .accessibilityState,
    ).toEqual({ expanded: true });
  });

  it('keeps the unsaved On choice if the bell is tapped before alarm settings opens', async () => {
    let releaseExit!: () => void;
    motion.afterOverlayExit.mockImplementation((next: () => void) => {
      releaseExit = next;
      return () => {};
    });
    storage.getUserProfile.mockResolvedValue({
      ...ENABLED_PROFILE,
      cardPaymentReminderEnabled: false,
    });
    const tree = await renderChrome();
    const bell = () =>
      tree.root.findByProps({ accessibilityLabel: 'Card payment reminder' });

    await act(async () => {
      bell().props.onPress();
      await Promise.resolve();
    });
    await act(async () => {
      tree.root.findByType(Toggle).props.onValueChange(true);
    });

    let pending!: Promise<void>;
    await act(async () => {
      pending = footerOf(tree).props.onSave();
      await Promise.resolve();
    });

    await act(async () => {
      bell().props.onPress();
      await Promise.resolve();
    });
    await act(async () => {
      releaseExit();
      await pending;
    });

    expect(capture.requestExactAlarmPermission).not.toHaveBeenCalled();
    expect(storage.updateCardPaymentReminderPrefs).not.toHaveBeenCalled();
    expect(tree.root.findByType(Toggle).props.value).toBe(true);
  });

  it('hides the dialog while Grant is asking Android, then shows it again', async () => {
    let releaseGrant!: () => void;
    capture.checkNotificationPermission.mockResolvedValue(false);
    capture.requestNotificationPermission.mockImplementation(
      () =>
        new Promise<boolean>((resolve) => {
          releaseGrant = () => resolve(false);
        }),
    );
    storage.getUserProfile.mockResolvedValue(ENABLED_PROFILE);
    const tree = await renderChrome();

    const grant = tree.root.find(
      (node) => node.props.label === 'Grant permission',
    );

    await act(async () => {
      grant.props.onPress();
      await Promise.resolve();
    });

    expect(tree.root.findAllByType(CenteredOverlay)).toHaveLength(0);
    expect(capture.requestNotificationPermission).toHaveBeenCalledTimes(1);

    await act(async () => {
      releaseGrant();
      await Promise.resolve();
    });

    expect(tree.root.findAllByType(CenteredOverlay)).toHaveLength(1);
  });
});
