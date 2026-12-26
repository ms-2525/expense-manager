import { Keyboard, Platform, type KeyboardEvent } from 'react-native';

import {
  focusHostTextInput,
  hostImeBlurToFocusGapMs,
  hostImeMaxAttempts,
  hostImeShowWaitMs,
} from '@/ui/components/focusHostTextInput';

type ShowListener = (event: KeyboardEvent) => void;

function makeInput(focused = false) {
  const input = {
    focused,
    focus: jest.fn(() => {
      input.focused = true;
    }),
    blur: jest.fn(() => {
      input.focused = false;
    }),
    isFocused: () => input.focused,
  };
  return input;
}

describe('focusHostTextInput', () => {
  const originalOs = Platform.OS;
  let showListeners: ShowListener[];
  let removeCount: number;

  beforeEach(() => {
    jest.useFakeTimers();
    showListeners = [];
    removeCount = 0;
    Object.defineProperty(Platform, 'OS', {
      configurable: true,
      get: () => 'android',
    });
    jest.spyOn(Keyboard, 'addListener').mockImplementation(((
      event: string,
      listener: ShowListener,
    ) => {
      if (event === 'keyboardDidShow') showListeners.push(listener);
      return {
        remove: () => {
          removeCount += 1;
          showListeners = showListeners.filter((fn) => fn !== listener);
        },
      };
    }) as typeof Keyboard.addListener);
    jest.spyOn(Keyboard, 'isVisible').mockReturnValue(false);
    jest.spyOn(Keyboard, 'metrics').mockReturnValue(undefined);
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    Object.defineProperty(Platform, 'OS', {
      configurable: true,
      get: () => originalOs,
    });
  });

  function emitShow(height: number | undefined) {
    const event = {
      endCoordinates: {
        height,
        screenX: 0,
        screenY: 0,
        width: 0,
      },
    } as KeyboardEvent;
    for (const listener of [...showListeners]) listener(event);
  }

  it('does nothing when there is no input', () => {
    const cancel = focusHostTextInput(null);
    expect(typeof cancel).toBe('function');
    expect(Keyboard.addListener).not.toHaveBeenCalled();
    cancel();
  });

  it('focuses once on iOS and does not retry', () => {
    Object.defineProperty(Platform, 'OS', {
      configurable: true,
      get: () => 'ios',
    });
    const input = makeInput(false);
    focusHostTextInput(input);
    expect(input.focus).toHaveBeenCalledTimes(1);
    expect(input.blur).not.toHaveBeenCalled();
    expect(Keyboard.addListener).not.toHaveBeenCalled();
    jest.advanceTimersByTime(hostImeShowWaitMs * hostImeMaxAttempts);
    expect(input.focus).toHaveBeenCalledTimes(1);
  });

  it('focuses immediately on Android when the field is not already focused', () => {
    const input = makeInput(false);
    focusHostTextInput(input);
    expect(input.focus).toHaveBeenCalledTimes(1);
    expect(input.blur).not.toHaveBeenCalled();
  });

  it('blurs a field that is already focused before asking again', () => {
    const input = makeInput(true);
    focusHostTextInput(input);
    expect(input.focus).not.toHaveBeenCalled();
    expect(input.blur).toHaveBeenCalledTimes(1);
    jest.advanceTimersByTime(hostImeBlurToFocusGapMs - 1);
    expect(input.focus).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);
    expect(input.focus).toHaveBeenCalledTimes(1);
  });

  it('stops when the keyboard shows and does not blur that open keyboard', () => {
    const input = makeInput(false);
    focusHostTextInput(input);
    emitShow(320);
    jest.advanceTimersByTime(
      hostImeShowWaitMs * hostImeMaxAttempts + hostImeBlurToFocusGapMs,
    );
    expect(input.focus).toHaveBeenCalledTimes(1);
    expect(input.blur).not.toHaveBeenCalled();
    expect(removeCount).toBe(1);
    emitShow(320);
    expect(input.blur).not.toHaveBeenCalled();
  });

  it.each([undefined, 0, Number.NaN])(
    'keeps waiting when keyboard height is %s',
    (height) => {
      const input = makeInput(false);
      focusHostTextInput(input);
      emitShow(height);
      jest.advanceTimersByTime(hostImeShowWaitMs);
      expect(input.blur).toHaveBeenCalledTimes(1);
    },
  );

  it('accepts an already-focused field when the keyboard is still open', () => {
    jest.spyOn(Keyboard, 'isVisible').mockReturnValue(true);
    const input = makeInput(true);
    focusHostTextInput(input);
    expect(input.focus).not.toHaveBeenCalled();
    expect(input.blur).not.toHaveBeenCalled();
    jest.advanceTimersByTime(hostImeShowWaitMs * 2);
    expect(input.blur).not.toHaveBeenCalled();
  });

  it('moves focus without retrying when the keyboard is already open', () => {
    jest.spyOn(Keyboard, 'isVisible').mockReturnValue(true);
    const input = makeInput(false);
    focusHostTextInput(input);
    expect(input.focus).toHaveBeenCalledTimes(1);
    jest.advanceTimersByTime(hostImeShowWaitMs * hostImeMaxAttempts);
    expect(input.blur).not.toHaveBeenCalled();
    expect(input.focus).toHaveBeenCalledTimes(1);
  });

  it('blurs then focuses again when the keyboard never shows', () => {
    const input = makeInput(false);
    focusHostTextInput(input);
    jest.advanceTimersByTime(hostImeShowWaitMs - 1);
    expect(input.blur).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);
    expect(input.blur).toHaveBeenCalledTimes(1);
    expect(input.focus).toHaveBeenCalledTimes(1);
    jest.advanceTimersByTime(hostImeBlurToFocusGapMs - 1);
    expect(input.focus).toHaveBeenCalledTimes(1);
    jest.advanceTimersByTime(1);
    expect(input.focus).toHaveBeenCalledTimes(2);
  });

  it('does not pull focus back when the field was left before the wait ends', () => {
    const input = makeInput(false);
    focusHostTextInput(input);
    input.focused = false;
    jest.advanceTimersByTime(hostImeShowWaitMs + hostImeBlurToFocusGapMs);
    expect(input.focus).toHaveBeenCalledTimes(1);
    expect(input.blur).not.toHaveBeenCalled();
  });

  it('does not cancel a scheduled retry when a keyboard show arrives while blurred', () => {
    const input = makeInput(false);
    focusHostTextInput(input);
    jest.advanceTimersByTime(hostImeShowWaitMs);
    expect(input.blur).toHaveBeenCalledTimes(1);
    emitShow(280);
    jest.advanceTimersByTime(hostImeBlurToFocusGapMs);
    expect(input.focus).toHaveBeenCalledTimes(2);
  });

  it('stops retrying after the keyboard shows on a later attempt', () => {
    const input = makeInput(false);
    focusHostTextInput(input);
    jest.advanceTimersByTime(hostImeShowWaitMs + hostImeBlurToFocusGapMs);
    expect(input.focus).toHaveBeenCalledTimes(2);
    emitShow(300);
    jest.advanceTimersByTime(
      (hostImeShowWaitMs + hostImeBlurToFocusGapMs) * hostImeMaxAttempts,
    );
    expect(input.focus).toHaveBeenCalledTimes(2);
    expect(input.blur).toHaveBeenCalledTimes(1);
  });

  it('releases the focus latch after the last failed attempt', () => {
    const input = makeInput(false);
    focusHostTextInput(input);
    for (let attempt = 1; attempt < hostImeMaxAttempts; attempt += 1) {
      jest.advanceTimersByTime(hostImeShowWaitMs + hostImeBlurToFocusGapMs);
    }
    expect(input.focus).toHaveBeenCalledTimes(hostImeMaxAttempts);
    const blursBeforeGiveUp = input.blur.mock.calls.length;
    jest.advanceTimersByTime(hostImeShowWaitMs);
    expect(input.blur.mock.calls.length).toBe(blursBeforeGiveUp + 1);
    expect(input.focused).toBe(false);
    jest.advanceTimersByTime(hostImeShowWaitMs + hostImeBlurToFocusGapMs);
    expect(input.focus).toHaveBeenCalledTimes(hostImeMaxAttempts);
    expect(removeCount).toBe(1);
  });

  it('cancel during the show wait does not retry', () => {
    const input = makeInput(false);
    const cancel = focusHostTextInput(input);
    cancel();
    jest.advanceTimersByTime(
      (hostImeShowWaitMs + hostImeBlurToFocusGapMs) * hostImeMaxAttempts,
    );
    expect(input.focus).toHaveBeenCalledTimes(1);
    expect(input.blur).not.toHaveBeenCalled();
    expect(removeCount).toBe(1);
  });

  it('cancel during the blur gap does not focus again', () => {
    const input = makeInput(true);
    const cancel = focusHostTextInput(input);
    expect(input.blur).toHaveBeenCalledTimes(1);
    cancel();
    jest.advanceTimersByTime(hostImeBlurToFocusGapMs);
    expect(input.focus).not.toHaveBeenCalled();
  });
});
