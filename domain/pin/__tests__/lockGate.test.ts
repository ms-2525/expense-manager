import {
  pinLockCoversApp,
  pinLockShowsKeypad,
  pinSplashMayHide,
  type PinLockGateInput,
} from '../lockGate';

const base: PinLockGateInput = {
  statusKnown: false,
  pinEnabled: false,
  sessionUnlocked: false,
  readFailed: false,
};

describe('pinLockCoversApp / pinLockShowsKeypad / pinSplashMayHide', () => {
  it('covers Home with no keypad while PIN status is unknown (splash stays)', () => {
    const input = { ...base };
    expect(pinLockCoversApp(input)).toBe(true);
    expect(pinLockShowsKeypad(input)).toBe(false);
    expect(pinSplashMayHide(false)).toBe(false);
  });

  it('does not cover when PIN is off after a successful read', () => {
    const input: PinLockGateInput = {
      ...base,
      statusKnown: true,
      pinEnabled: false,
      sessionUnlocked: true,
    };
    expect(pinLockCoversApp(input)).toBe(false);
    expect(pinLockShowsKeypad(input)).toBe(false);
    expect(pinSplashMayHide(true)).toBe(true);
  });

  it('shows the keypad when PIN is on and the session is locked', () => {
    const input: PinLockGateInput = {
      ...base,
      statusKnown: true,
      pinEnabled: true,
      sessionUnlocked: false,
    };
    expect(pinLockCoversApp(input)).toBe(true);
    expect(pinLockShowsKeypad(input)).toBe(true);
  });

  it('hides the wall after a correct PIN', () => {
    const input: PinLockGateInput = {
      ...base,
      statusKnown: true,
      pinEnabled: true,
      sessionUnlocked: true,
    };
    expect(pinLockCoversApp(input)).toBe(false);
    expect(pinLockShowsKeypad(input)).toBe(false);
  });

  it('stays locked with a keypad when the PIN read throws (fail closed)', () => {
    const input: PinLockGateInput = {
      statusKnown: true,
      pinEnabled: false,
      sessionUnlocked: true,
      readFailed: true,
    };
    expect(pinLockCoversApp(input)).toBe(true);
    expect(pinLockShowsKeypad(input)).toBe(true);
    expect(pinSplashMayHide(true)).toBe(true);
  });
});
