/**
 * Card-reminder overlay Save must be FormFooter (shared lock), not homemade Buttons.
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
  updateCardPaymentReminderPrefs: jest.fn(),
}));

jest.mock('@/application/cards/syncCardPaymentReminderSchedule', () => ({
  syncCardPaymentReminderSchedule: jest.fn(),
}));

jest.mock('@/capture', () => ({
  checkNotificationPermission: jest.fn(async () => true),
  requestNotificationPermission: jest.fn(async () => true),
}));

jest.mock('@/ui/components/TimeField', () => ({
  TimeField: () => null,
}));

function Harness() {
  const { dialog } = useCardPaymentReminderChrome({ userId: 'user-1' });
  return <>{dialog}</>;
}

describe('useCardPaymentReminderChrome', () => {
  const os = Platform.OS;

  beforeEach(() => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' });
  });

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: os });
  });

  it('puts overlay Save/Cancel on FormFooter with safeArea false', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<Harness />);
    });

    const footers = tree!.root.findAllByType(FormFooter);
    expect(footers).toHaveLength(1);
    expect(footers[0]!.props.safeArea).toBe(false);
    expect(typeof footers[0]!.props.onSave).toBe('function');
    expect(typeof footers[0]!.props.onCancel).toBe('function');

    const overlay = tree!.root.findByProps({ testID: 'reminder-overlay' });
    expect(JSON.parse(overlay.props.accessibilityLabel)).toEqual(
      selectSheetStyles.sheet,
    );
  });
});
