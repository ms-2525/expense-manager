/**
 * Regression: account-wise master hop must scroll when many accounts overflow
 * (e.g. Cashback rates with Bank + Credit card groups).
 */

import React from 'react';
import { StyleSheet } from 'react-native';
import renderer, { act } from 'react-test-renderer';

const screenPropsLog: Array<Record<string, unknown>> = [];

jest.mock('@/ui/components/Screen', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    Screen: (props: Record<string, unknown>) => {
      screenPropsLog.push(props);
      return <View testID="screen">{props.children}</View>;
    },
  };
});

jest.mock('expo-router', () => {
  const { useEffect } = require('react');
  return {
    useRouter: () => ({ push: jest.fn() }),
    useFocusEffect: (cb: () => void | (() => void)) => {
      useEffect(() => cb(), [cb]);
    },
  };
});

jest.mock('@/storage/mode/DataModeContext', () => ({
  useDataMode: () => ({ userId: 'user-1' }),
}));

jest.mock('@/storage/local', () => ({
  openAppDatabase: jest.fn(async () => ({})),
  listAccounts: jest.fn(async () => [
    {
      id: 'a1',
      name: 'AXIS BANK',
      type: 'Bank',
      icon: null,
    },
    {
      id: 'a2',
      name: 'CC_AXIS ACE',
      type: 'Credit card',
      icon: null,
    },
  ]),
  listAccountTypes: jest.fn(async () => [
    { id: 't1', name: 'Bank', sortOrder: 0 },
    { id: 't2', name: 'Credit card', sortOrder: 1 },
  ]),
  countMasterRows: jest.fn(async () => 2),
}));

jest.mock('@/storage/local/profile', () => ({
  getUserProfile: jest.fn(async () => ({ groupAccountsByType: true })),
}));

jest.mock('@/ui/accounts/AccountTypeGroupingChrome', () => {
  const React = require('react');
  const { View, Text } = require('react-native');
  return {
    ACCOUNT_TYPE_FILTER_ALL: 'all',
    AccountTypeFilterChips: () => <View testID="chips" />,
    AccountTypeGroupSection: ({
      label,
      children,
    }: {
      label: string;
      children: React.ReactNode;
    }) => (
      <View>
        <Text>{label}</Text>
        {children}
      </View>
    ),
    buildAccountTypeFilterChips: () => [],
    filterAccountTypeGroups: (groups: unknown[]) => groups,
  };
});

jest.mock('@/domain/accounts', () => ({
  groupAccountsByTypeOrder: (
    accounts: Array<{ id: string; name: string; type: string }>,
  ) => [
    {
      key: 'Bank',
      label: 'Bank',
      items: accounts.filter((a) => a.type === 'Bank'),
    },
    {
      key: 'Credit card',
      label: 'Credit card',
      items: accounts.filter((a) => a.type === 'Credit card'),
    },
  ],
}));

import { MasterAccountPicker } from '@/ui/masters/MasterAccountPicker';

describe('MasterAccountPicker scroll', () => {
  beforeEach(() => {
    screenPropsLog.length = 0;
  });

  it('enables Screen scroll so overflowing account groups can move', async () => {
    await act(async () => {
      renderer.create(
        <MasterAccountPicker
          entityLabel="cashback rates"
          listPath="/settings/cashback-rates"
          masterType="cashback_rate"
          countSingular="rate"
          countPlural="rates"
        />,
      );
      await Promise.resolve();
      await Promise.resolve();
    });

    const loaded = screenPropsLog.find((p) => p.scroll === true);
    expect(loaded).toBeTruthy();
    expect(loaded!.scroll).toBe(true);
    const pad = StyleSheet.flatten(loaded!.contentStyle as object);
    // Extra end inset so the last card can lift clear of the gesture bar.
    expect(pad.paddingBottom).toBeGreaterThan(32);
    // flex:1 on scroll contentContainerStyle pins height and blocks overflow.
    expect(pad.flex).toBeUndefined();
  });
});
