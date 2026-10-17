/**
 * Android Back from App settings must not flash a hidden permissions dialog.
 * The dialog is unmounted, the shared overlay-exit clock runs, then settings
 * opens. The dialog is shown again only after that screen closes.
 */

import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { Button } from '@/ui/components/Button';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';

import { SmsHelperPermissionsHeaderButton } from '../SmsHelperPermissionsHeaderButton';
import { useSmsHelperPermissionsChrome } from '../useSmsHelperPermissionsChrome';

jest.mock('@/ui/components/CenteredOverlay', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    CenteredOverlay: ({
      visible,
      children,
      footer,
    }: {
      visible: boolean;
      children: React.ReactNode;
      footer?: React.ReactNode;
    }) =>
      visible ? (
        <View>
          {children}
          {footer}
        </View>
      ) : null,
  };
});

jest.mock('../SmsHelperPermissionsHeaderButton', () => ({
  SmsHelperPermissionsHeaderButton: 'PermissionsHeader',
}));

jest.mock('@/ui/motion/afterOverlayExit', () => ({
  afterOverlayExit: jest.fn((next: () => void) => {
    next();
    return () => {};
  }),
}));

jest.mock('../smsOsPermissions', () => ({
  grantMissingSmsOsPermissions: jest.fn(async (snapshot: unknown) => snapshot),
  loadSmsOsPermissions: jest.fn(async () => ({
    rows: [
      { key: 'sms', label: 'SMS read', granted: false },
      { key: 'notifications', label: 'Notifications', granted: false },
      { key: 'battery', label: 'Battery unrestricted', granted: false },
    ],
    allGranted: false,
  })),
  openSmsOsPermissionSettings: jest.fn(async () => undefined),
}));

const motion = jest.requireMock('@/ui/motion/afterOverlayExit') as {
  afterOverlayExit: jest.Mock;
};
const os = jest.requireMock('../smsOsPermissions') as {
  grantMissingSmsOsPermissions: jest.Mock;
  loadSmsOsPermissions: jest.Mock;
  openSmsOsPermissionSettings: jest.Mock;
};

function Harness() {
  const chrome = useSmsHelperPermissionsChrome();
  return (
    <>
      {chrome.headerButton}
      {chrome.dialog}
    </>
  );
}

function dialogs(tree: renderer.ReactTestRenderer) {
  return tree.root.findAllByType(CenteredOverlay);
}

function press(tree: renderer.ReactTestRenderer, label: string) {
  const button = tree.root
    .findAllByType(Button)
    .find((item) => item.props.label === label);
  if (!button) throw new Error(`Missing button ${label}`);
  button.props.onPress();
}

describe('SMS Helper permissions dialog and system settings', () => {
  let tree: renderer.ReactTestRenderer;

  beforeEach(() => {
    jest.clearAllMocks();
    motion.afterOverlayExit.mockImplementation((next: () => void) => {
      next();
      return () => {};
    });
    os.openSmsOsPermissionSettings.mockImplementation(async () => undefined);
    os.grantMissingSmsOsPermissions.mockImplementation(
      async (snapshot: unknown) => snapshot,
    );
  });

  afterEach(() => {
    act(() => {
      tree?.unmount();
    });
  });

  async function mount() {
    await act(async () => {
      tree = renderer.create(<Harness />);
      await Promise.resolve();
    });
  }

  async function openFromHeader() {
    await act(async () => {
      tree.root.findByType(SmsHelperPermissionsHeaderButton).props.onPress();
    });
  }

  it('hides the dialog before App settings opens and shows it again after', async () => {
    let releaseExit!: () => void;
    let cancelExit!: () => void;
    let releaseSettings!: () => void;
    motion.afterOverlayExit.mockImplementation((next: () => void) => {
      releaseExit = next;
      cancelExit = () => {};
      return () => {
        cancelExit();
      };
    });
    os.openSmsOsPermissionSettings.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          releaseSettings = resolve;
        }),
    );

    await mount();
    await openFromHeader();
    expect(dialogs(tree)[0]!.props.visible).toBe(true);

    await act(async () => {
      press(tree, 'Open settings');
    });

    expect(dialogs(tree)).toHaveLength(0);
    expect(os.openSmsOsPermissionSettings).not.toHaveBeenCalled();

    await act(async () => {
      releaseExit();
      await Promise.resolve();
    });

    expect(os.openSmsOsPermissionSettings).toHaveBeenCalledTimes(1);
    expect(dialogs(tree)).toHaveLength(0);

    await act(async () => {
      releaseSettings();
      await Promise.resolve();
    });

    expect(dialogs(tree)).toHaveLength(1);
    expect(dialogs(tree)[0]!.props.visible).toBe(true);

    act(() => {
      dialogs(tree)[0]!.props.onDismiss();
    });
    expect(dialogs(tree)[0]!.props.visible).toBe(false);
  });

  it('does not open App settings twice from a second tap', async () => {
    let releaseSettings!: () => void;
    os.openSmsOsPermissionSettings.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          releaseSettings = resolve;
        }),
    );

    await mount();
    await openFromHeader();

    await act(async () => {
      press(tree, 'Open settings');
      press(tree, 'Open settings');
      await Promise.resolve();
    });

    expect(os.openSmsOsPermissionSettings).toHaveBeenCalledTimes(1);

    await act(async () => {
      releaseSettings();
      await Promise.resolve();
    });
  });

  it('shows the dialog again if the permissions icon is tapped while settings is still open', async () => {
    let releaseSettings!: () => void;
    os.openSmsOsPermissionSettings.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          releaseSettings = resolve;
        }),
    );

    await mount();
    await openFromHeader();
    await act(async () => {
      press(tree, 'Open settings');
      await Promise.resolve();
    });
    expect(dialogs(tree)).toHaveLength(0);

    await act(async () => {
      tree.root.findByType(SmsHelperPermissionsHeaderButton).props.onPress();
    });

    expect(dialogs(tree)).toHaveLength(1);
    expect(dialogs(tree)[0]!.props.visible).toBe(true);

    await act(async () => {
      releaseSettings();
      await Promise.resolve();
    });
    expect(dialogs(tree)[0]!.props.visible).toBe(true);
  });

  it('hides the dialog while Grant is talking to Android, then shows it if something is still missing', async () => {
    let releaseGrant!: () => void;
    os.grantMissingSmsOsPermissions.mockImplementation(
      () =>
        new Promise((resolve) => {
          releaseGrant = () =>
            resolve({
              rows: [],
              allGranted: false,
            });
        }),
    );

    await mount();
    await openFromHeader();

    await act(async () => {
      press(tree, 'Grant permission');
      await Promise.resolve();
    });

    expect(dialogs(tree)).toHaveLength(0);
    expect(os.grantMissingSmsOsPermissions).toHaveBeenCalledTimes(1);

    await act(async () => {
      releaseGrant();
      await Promise.resolve();
    });

    expect(dialogs(tree)).toHaveLength(1);
    expect(dialogs(tree)[0]!.props.visible).toBe(true);
  });
});
