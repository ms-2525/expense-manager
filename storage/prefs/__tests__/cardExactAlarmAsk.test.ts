import {
  hasCardExactAlarmBeenAsked,
  markCardExactAlarmAsked,
  CARD_EXACT_ALARM_ASK_KEY,
} from '../cardExactAlarmAsk';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
}));

import AsyncStorage from '@react-native-async-storage/async-storage';

describe('card exact alarm ask storage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('reports not asked when the key is missing', async () => {
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
    await expect(hasCardExactAlarmBeenAsked()).resolves.toBe(false);
    expect(AsyncStorage.getItem).toHaveBeenCalledWith(CARD_EXACT_ALARM_ASK_KEY);
  });

  it('reports asked only for the persisted marker', async () => {
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue('1');
    await expect(hasCardExactAlarmBeenAsked()).resolves.toBe(true);
  });

  it('fails safe when storage throws', async () => {
    (AsyncStorage.getItem as jest.Mock).mockRejectedValue(new Error('boom'));
    await expect(hasCardExactAlarmBeenAsked()).resolves.toBe(false);
  });

  it('persists the marker', async () => {
    await markCardExactAlarmAsked();
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      CARD_EXACT_ALARM_ASK_KEY,
      '1',
    );
  });
});
