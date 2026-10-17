import React, { useState } from 'react';
import renderer, { act } from 'react-test-renderer';

import type { SmsHelperFeatureToggles } from '@/storage/local/smsHelper';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { Toggle } from '@/ui/components/Toggle';
import { WarningDialog } from '@/ui/components/WarningDialog';
import { SmsHelperFeatureHeaderButton } from '../SmsHelperFeatureHeaderButton';
import { useSmsHelperFeatureChrome } from '../useSmsHelperFeatureChrome';

jest.mock('@/ui/components/CenteredOverlay', () => ({ CenteredOverlay: 'CaptureEditor' }));
jest.mock('@/ui/components/Toggle', () => ({ Toggle: 'CaptureToggle' }));
jest.mock('../SmsHelperFeatureHeaderButton', () => ({ SmsHelperFeatureHeaderButton: 'CaptureHeader' }));
jest.mock('@/ui/components/WarningDialog', () => ({
  WarningDialog: 'CaptureNotice', WarningDialogBody: 'CaptureBody', warningDialogStyles: { body: {} },
}));
jest.mock('@/storage/local', () => ({
  openAppDatabase: jest.fn(async () => ({})),
  updateSmsHelperFeatureToggles: jest.fn(),
}));
jest.mock('../syncSmsLiveTrayGate', () => ({ syncSmsLiveTrayGate: jest.fn(async () => {}) }));
jest.mock('../notifications', () => ({ ensureSmsNotificationSetup: jest.fn(async () => true) }));

const storage = jest.requireMock('@/storage/local') as { updateSmsHelperFeatureToggles: jest.Mock };
const gate = jest.requireMock('../syncSmsLiveTrayGate') as { syncSmsLiveTrayGate: jest.Mock };
const notifications = jest.requireMock('../notifications') as { ensureSmsNotificationSetup: jest.Mock };
const changed = jest.fn();
const parsingOn = jest.fn(async () => {});

function CaptureHarness({ initial, userId = 'sms-user' }: { initial: SmsHelperFeatureToggles; userId?: string | null }) {
  const [toggles, setToggles] = useState(initial);
  const chrome = useSmsHelperFeatureChrome({
    userId, toggles,
    onTogglesChange: (next) => { changed(next); setToggles(next); },
    onParsingTurnedOn: parsingOn,
  });
  return <>{chrome.headerButton}{chrome.dialog}</>;
}

describe('SMS capture toggle and native publication feedback', () => {
  let tree: renderer.ReactTestRenderer;
  function mount(initial = { parsingEnabled: true, liveNotificationsEnabled: false }, userId: string | null = 'sms-user') {
    act(() => { tree = renderer.create(<CaptureHarness initial={initial} userId={userId} />); });
  }
  const toggles = () => tree.root.findAllByType(Toggle);
  const notice = () => tree.root.findByType(WarningDialog).props;

  beforeEach(() => {
    jest.clearAllMocks();
    storage.updateSmsHelperFeatureToggles.mockImplementation(async (_db, _user, patch) => ({
      parsingEnabled: true, liveNotificationsEnabled: false, ...patch,
    }));
    gate.syncSmsLiveTrayGate.mockReset().mockResolvedValue(undefined);
    notifications.ensureSmsNotificationSetup.mockReset().mockResolvedValue(true);
  });
  afterEach(() => { act(() => { tree.unmount(); }); });

  it('opens the existing editor from its header and closes it without a write', () => {
    mount();
    expect(tree.root.findByType(CenteredOverlay).props.visible).toBe(false);
    act(() => { tree.root.findByType(SmsHelperFeatureHeaderButton).props.onPress(); });
    expect(tree.root.findByType(CenteredOverlay).props.visible).toBe(true);
    act(() => { tree.root.findByType(CenteredOverlay).props.onDismiss(); });
    expect(tree.root.findByType(CenteredOverlay).props.visible).toBe(false);
    expect(storage.updateSmsHelperFeatureToggles).not.toHaveBeenCalled();
  });

  it('waits for native publication before showing Live as on and blocks dismissal while busy', async () => {
    mount();
    act(() => { tree.root.findByType(SmsHelperFeatureHeaderButton).props.onPress(); });
    let publish!: () => void;
    gate.syncSmsLiveTrayGate.mockReturnValueOnce(new Promise<void>((resolve) => { publish = resolve; }));
    await act(async () => { toggles()[1].props.onValueChange(true); });
    expect(toggles()[1].props.value).toBe(false);
    expect(toggles().every((toggle) => toggle.props.disabled)).toBe(true);
    expect(changed).not.toHaveBeenCalled();
    act(() => { tree.root.findByType(CenteredOverlay).props.onDismiss(); });
    expect(tree.root.findByType(CenteredOverlay).props.visible).toBe(true);
    await act(async () => { publish(); });
    expect(toggles()[1].props.value).toBe(true);
    expect(toggles()[1].props.disabled).toBe(false);
  });

  it('keeps Live off and avoids saving when notification permission is denied', async () => {
    mount(); notifications.ensureSmsNotificationSetup.mockResolvedValue(false);
    await act(async () => { toggles()[1].props.onValueChange(true); });
    expect(toggles()[1].props.value).toBe(false);
    expect(storage.updateSmsHelperFeatureToggles).not.toHaveBeenCalled();
  });

  it.each(['permission', 'save', 'publication'])('shows a recoverable error notice for a %s failure', async (step) => {
    mount();
    const error = new Error('SMS settings failed');
    if (step === 'permission') notifications.ensureSmsNotificationSetup.mockRejectedValueOnce(error);
    if (step === 'save') storage.updateSmsHelperFeatureToggles.mockRejectedValueOnce(error);
    if (step === 'publication') gate.syncSmsLiveTrayGate.mockRejectedValueOnce(error);
    await act(async () => { toggles()[1].props.onValueChange(true); });
    expect(notice()).toMatchObject({ visible: true, mode: 'notice', message: 'SMS settings failed' });
    expect(toggles()[1].props.value).toBe(false);
    expect(toggles()[1].props.disabled).toBe(false);
    expect(changed).not.toHaveBeenCalled();
    act(() => { notice().onCancel(); });
    expect(notice().visible).toBe(false);
    await act(async () => { toggles()[1].props.onValueChange(true); });
    expect(toggles()[1].props.value).toBe(true);
  });

  it('switches Live off without asking permission again', async () => {
    mount({ parsingEnabled: true, liveNotificationsEnabled: true });
    await act(async () => { toggles()[1].props.onValueChange(false); });
    expect(notifications.ensureSmsNotificationSetup).not.toHaveBeenCalled();
    expect(gate.syncSmsLiveTrayGate).toHaveBeenCalledWith({}, 'sms-user', expect.objectContaining({ liveNotificationsEnabled: false }));
    expect(toggles()[1].props.value).toBe(false);
  });

  it('disables Live while parsing is off', async () => {
    mount({ parsingEnabled: false, liveNotificationsEnabled: true });
    expect(toggles()[1].props).toMatchObject({ value: false, disabled: true });
    await act(async () => { toggles()[1].props.onValueChange(true); });
    expect(storage.updateSmsHelperFeatureToggles).not.toHaveBeenCalled();
  });

  it('refreshes the inbox only after parsing is successfully switched on', async () => {
    mount({ parsingEnabled: false, liveNotificationsEnabled: false });
    await act(async () => { toggles()[0].props.onValueChange(true); });
    expect(toggles()[0].props.value).toBe(true);
    expect(parsingOn).toHaveBeenCalledTimes(1);
  });

  it('does not save until the profile is ready', async () => {
    mount(undefined, null);
    await act(async () => { toggles()[0].props.onValueChange(false); });
    expect(storage.updateSmsHelperFeatureToggles).not.toHaveBeenCalled();
    expect(toggles()[0].props.value).toBe(true);
  });
});
