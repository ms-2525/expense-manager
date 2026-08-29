/**
 * Overlay CTAs (Cancel / Apply / Done / Grant) sit in CenteredOverlay footer.
 */

import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { Button } from '@/ui/components/Button';
import { HomePeriodControl } from '@/ui/components/HomePeriodControl';
import { MultiSelectPillRow } from '@/ui/components/MultiSelectPillRow';
import {
  OverlaySheetFooter,
  selectSheetStyles,
} from '@/ui/components/selectSheetStyles';
import { useSmsHelperPermissionsChrome } from '@/ui/sms/useSmsHelperPermissionsChrome';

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
      <View testID="overlay">
        <View
          testID="overlay-body"
          accessibilityLabel={JSON.stringify(bodyStyle ?? null)}
        >
          {children}
        </View>
        {footer ? <View testID="overlay-footer">{footer}</View> : null}
      </View>
    ),
  };
});

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

jest.mock('@/ui/hooks/useReopenSheetAfterManageGear', () => ({
  useReopenSheetAfterManageGear: () => ({
    pressSheetGear: () => {},
  }),
}));

jest.mock('@/ui/hooks/useHomeOverview', () => ({
  HOME_PERIOD_OPTIONS: [
    { key: 'day', title: 'Day' },
    { key: 'week', title: 'Week' },
    { key: 'month', title: 'Month' },
    { key: 'year', title: 'Current financial year' },
    { key: 'custom', title: 'Custom range' },
    { key: 'all_time', title: 'All time' },
  ],
}));

jest.mock('@/ui/components/DateField', () => ({
  DateField: () => null,
}));

jest.mock('@/ui/sms/smsOsPermissions', () => ({
  grantMissingSmsOsPermissions: jest.fn(async (s: unknown) => s),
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

jest.mock('@/ui/sms/SmsHelperPermissionsHeaderButton', () => ({
  SmsHelperPermissionsHeaderButton: () => null,
}));

function buttonLabels(node: renderer.ReactTestInstance): string[] {
  return node
    .findAllByType(Button)
    .map((b) => b.props.label)
    .filter((label): label is string => typeof label === 'string');
}

function SmsPermissionsHarness() {
  const { dialog } = useSmsHelperPermissionsChrome();
  return <>{dialog}</>;
}

describe('overlay footer chrome', () => {
  it('exports the Search Filters Cancel/Apply numbers once', () => {
    expect(selectSheetStyles.overlayFooter).toMatchObject({
      flexDirection: 'row',
      gap: 10,
      paddingHorizontal: 12,
      paddingTop: 12,
      paddingBottom: 14,
    });
    expect(selectSheetStyles.overlayFooterBtn).toMatchObject({
      width: '100%',
    });
    expect(OverlaySheetFooter).toEqual(expect.any(Function));
  });

  it('Filters, Analysis, Home, Tags, SMS permissions use OverlaySheetFooter', () => {
    const files = [
      'ui/components/TransactionFilterSheet.tsx',
      'ui/analysis/AnalysisChrome.tsx',
      'ui/components/HomePeriodControl.tsx',
      'ui/components/MultiSelectPillRow.tsx',
      'ui/sms/useSmsHelperPermissionsChrome.tsx',
    ];
    const fs = require('node:fs') as typeof import('node:fs');
    const path = require('node:path') as typeof import('node:path');
    const root = path.join(__dirname, '../../..');
    for (const rel of files) {
      const src = fs.readFileSync(path.join(root, rel), 'utf8');
      expect(src).toContain('<OverlaySheetFooter');
      expect(src).not.toMatch(/footerBtn:\s*\{/);
    }
  });

  it('puts Home custom-range Cancel/Apply in the overlay footer', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <HomePeriodControl
          period={{ mode: 'month', anchorIso: '2026-08-01' }}
          periodLabel="Aug 2026"
          dateDisplayFormat="DD-MM-YYYY"
          dataBounds={{ minIso: '2020-01-01', maxIso: '2026-12-31' }}
          canStepBack
          canStepForward
          onSelectMode={() => {}}
          onStep={() => {}}
          onCustomRange={() => {}}
        />,
      );
    });

    const overlays = tree!.root.findAllByProps({ testID: 'overlay' });
    const custom = overlays.find((overlay) => {
      const footers = overlay.findAllByProps({ testID: 'overlay-footer' });
      if (footers.length === 0) return false;
      return buttonLabels(footers[0]!).includes('Apply');
    });
    expect(custom).toBeDefined();
    const footer = custom!.findByProps({ testID: 'overlay-footer' });
    const body = custom!.findByProps({ testID: 'overlay-body' });
    expect(buttonLabels(footer)).toEqual(['Cancel', 'Apply']);
    expect(buttonLabels(body)).not.toContain('Apply');
    expect(JSON.parse(body.props.accessibilityLabel)).toEqual(
      selectSheetStyles.sheet,
    );
  });

  it('puts Tags Done in the overlay footer', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <MultiSelectPillRow
          label="Tags"
          options={[{ value: 't1', label: 'Food' }]}
          values={['t1']}
          onChange={() => {}}
        />,
      );
    });

    const overlay = tree!.root.findByProps({ testID: 'overlay' });
    const footer = overlay.findByProps({ testID: 'overlay-footer' });
    const body = overlay.findByProps({ testID: 'overlay-body' });
    expect(buttonLabels(footer)).toEqual(['Done']);
    expect(buttonLabels(body)).not.toContain('Done');
    expect(JSON.parse(body.props.accessibilityLabel)).toEqual(
      selectSheetStyles.sheet,
    );
  });

  it('puts SMS Helper Grant / Open settings in the overlay footer', async () => {
    let tree: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<SmsPermissionsHarness />);
      await Promise.resolve();
    });

    const overlay = tree!.root.findByProps({ testID: 'overlay' });
    const footer = overlay.findByProps({ testID: 'overlay-footer' });
    const body = overlay.findByProps({ testID: 'overlay-body' });
    expect(buttonLabels(footer)).toEqual([
      'Open settings',
      'Grant permission',
    ]);
    expect(buttonLabels(body)).toHaveLength(0);
  });
});
