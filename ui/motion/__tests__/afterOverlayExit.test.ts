import {
  afterHostImeFocus,
  afterOverlayExit,
  afterOverlayReplace,
  overlayHostImeFocusDelay,
  overlayExitDuration,
} from '@/ui/motion';

describe('afterOverlayReplace', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('runs next immediately when nothing is closing', () => {
    const next = jest.fn();
    afterOverlayReplace(false, next);
    expect(next).toHaveBeenCalledTimes(1);
    jest.advanceTimersByTime(overlayExitDuration);
    expect(next).toHaveBeenCalledTimes(1);
  });

  it('waits the overlay exit window when replacing a closing sheet', () => {
    const next = jest.fn();
    afterOverlayReplace(true, next);
    expect(next).not.toHaveBeenCalled();
    jest.advanceTimersByTime(overlayExitDuration - 1);
    expect(next).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);
    expect(next).toHaveBeenCalledTimes(1);
  });

  it('afterOverlayExit still waits the same clock', () => {
    const next = jest.fn();
    afterOverlayExit(next);
    expect(next).not.toHaveBeenCalled();
    jest.advanceTimersByTime(overlayExitDuration);
    expect(next).toHaveBeenCalledTimes(1);
  });

  it('afterHostImeFocus waits past overlay unmount so the host can take the IME', () => {
    const next = jest.fn();
    afterHostImeFocus(next);
    jest.advanceTimersByTime(overlayExitDuration);
    expect(next).not.toHaveBeenCalled();
    jest.advanceTimersByTime(overlayHostImeFocusDelay - overlayExitDuration - 1);
    expect(next).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);
    expect(next).toHaveBeenCalledTimes(1);
  });
});
