import {
  getSmsInAppAskState,
  setSmsInAppAskState,
  SMS_PERMISSION_ASK_KEY,
} from '../permissionAsk';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}));

import AsyncStorage from '@react-native-async-storage/async-storage';

describe('sms permission ask storage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns pending when key missing', async () => {
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
    await expect(getSmsInAppAskState()).resolves.toBe('pending');
    expect(AsyncStorage.getItem).toHaveBeenCalledWith(SMS_PERMISSION_ASK_KEY);
  });

  it('persists accepted and declined', async () => {
    await setSmsInAppAskState('accepted');
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      SMS_PERMISSION_ASK_KEY,
      'accepted',
    );

    (AsyncStorage.getItem as jest.Mock).mockResolvedValue('declined');
    await expect(getSmsInAppAskState()).resolves.toBe('declined');
  });
});
