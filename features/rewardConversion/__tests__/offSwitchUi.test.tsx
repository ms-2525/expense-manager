/**
 * Doorway off-switch: with REWARD_CONVERSION_ENABLED mocked false the
 * Cashback rates header ring renders nothing and the Reward conversion route
 * bounces to Cashback rates (Expo file routes cannot be unregistered).
 */

import React from 'react';
import renderer, { act } from 'react-test-renderer';

jest.mock('../config', () => ({
  REWARD_CONVERSION_ENABLED: false,
}));

const mockPush = jest.fn();
const mockReplace = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace }),
  useFocusEffect: jest.fn(),
  useNavigation: () => ({ setOptions: jest.fn(), goBack: jest.fn() }),
}));

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

jest.mock('@/ui/motion', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    MotionView: ({ children }: { children: React.ReactNode }) => (
      <View>{children}</View>
    ),
  };
});

jest.mock('@/storage/mode/DataModeContext', () => ({
  useDataMode: () => ({ userId: 'user-1' }),
}));

jest.mock('@/storage/local', () => ({
  openAppDatabase: jest.fn(async () => ({})),
  listAccounts: jest.fn(async () => []),
  listAccountTypes: jest.fn(async () => []),
  listCashbackRates: jest.fn(async () => []),
  getMasterScope: jest.fn(async () => 'global'),
  getUserProfile: jest.fn(async () => null),
}));

jest.mock('@/ui/hooks/useNoticeDialog', () => ({
  useNoticeDialog: () => ({
    showError: jest.fn(),
    showNotice: jest.fn(),
    dismissNotice: jest.fn(),
    noticeDialog: null,
  }),
}));

jest.mock('@/ui/hooks/useSoftRefreshLoading', () => ({
  useSoftRefreshLoading: () => ({
    loading: false,
    setLoading: jest.fn(),
    beginSoftLoad: jest.fn(),
    markSoftPainted: jest.fn(),
    clearSoftPainted: jest.fn(),
  }),
}));

jest.mock('../ui/RewardConversionEditorSheet', () => ({
  RewardConversionEditorSheet: () => null,
}));

import { RewardConversionHeaderRing } from '../ui/rewardConversionHeaderRing';
import { RewardConversionScreen } from '../ui/RewardConversionScreen';

describe('reward conversion doorway with the flag off', () => {
  beforeEach(() => {
    mockPush.mockClear();
    mockReplace.mockClear();
  });

  it('renders no reward conversion header ring', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<RewardConversionHeaderRing />);
    });
    expect(tree!.toJSON()).toBeNull();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('redirects the route to Cashback rates', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<RewardConversionScreen />);
    });
    expect(tree!.toJSON()).toBeNull();
    expect(mockReplace).toHaveBeenCalledWith('/settings/cashback-rates');
  });
});
