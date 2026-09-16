import { shouldAskCardExactAlarm } from '@/ui/cards/cardExactAlarmPrompt';

describe('shouldAskCardExactAlarm', () => {
  it('never asks while the bell is Off', () => {
    expect(
      shouldAskCardExactAlarm({
        enabled: false,
        persistedEnabled: false,
        alreadyAsked: false,
      }),
    ).toBe(false);
    expect(
      shouldAskCardExactAlarm({
        enabled: false,
        persistedEnabled: true,
        alreadyAsked: true,
      }),
    ).toBe(false);
  });

  it('always asks when the bell turns On', () => {
    expect(
      shouldAskCardExactAlarm({
        enabled: true,
        persistedEnabled: false,
        alreadyAsked: true,
      }),
    ).toBe(true);
  });

  it('asks once per install when the bell was already On (pre-update install)', () => {
    expect(
      shouldAskCardExactAlarm({
        enabled: true,
        persistedEnabled: true,
        alreadyAsked: false,
      }),
    ).toBe(true);
    expect(
      shouldAskCardExactAlarm({
        enabled: true,
        persistedEnabled: true,
        alreadyAsked: true,
      }),
    ).toBe(false);
  });
});
