import {
  imeHeightOpen,
  SHEET_IME_HIDE_FALLBACK_MS,
  sheetImeHideFallbackMs,
  sheetLayoutReadyOnOpen,
  sheetOverlayChromeVisible,
} from '@/ui/components/overlaySheetReady';
import { motionDuration } from '@/ui/motion/tokens';

describe('imeHeightOpen', () => {
  it('is false when the IME reports no height', () => {
    expect(imeHeightOpen(undefined)).toBe(false);
    expect(imeHeightOpen(null)).toBe(false);
    expect(imeHeightOpen(0)).toBe(false);
    expect(imeHeightOpen(Number.NaN)).toBe(false);
  });

  it('is true for a real keyboard height', () => {
    expect(imeHeightOpen(280)).toBe(true);
  });
});

describe('sheetLayoutReadyOnOpen', () => {
  it('lets dialogs paint even if the keyboard is up', () => {
    expect(sheetLayoutReadyOnOpen('dialog', 280)).toBe(true);
  });

  it('lets sheets paint when the keyboard is already gone', () => {
    expect(sheetLayoutReadyOnOpen('sheet', 0)).toBe(true);
    expect(sheetLayoutReadyOnOpen('sheet', undefined)).toBe(true);
  });

  it('holds the sheet card until the IME height clears', () => {
    expect(sheetLayoutReadyOnOpen('sheet', 320)).toBe(false);
  });
});

describe('sheetImeHideFallbackMs', () => {
  it('uses the sheet clock when the IME was up — not a shorter guess', () => {
    expect(SHEET_IME_HIDE_FALLBACK_MS).toBe(motionDuration.sheet);
    expect(sheetImeHideFallbackMs(true)).toBe(motionDuration.sheet);
  });

  it('starts no timer when the IME was already gone', () => {
    expect(sheetImeHideFallbackMs(false)).toBeNull();
  });
});

describe('sheetOverlayChromeVisible', () => {
  it('paints backdrop and card together after the sheet is ready', () => {
    expect(sheetOverlayChromeVisible(true, 'sheet', true)).toBe(true);
  });

  it('holds all sheet chrome while the IME is still up', () => {
    expect(sheetOverlayChromeVisible(true, 'sheet', false)).toBe(false);
  });

  it('lets dialogs paint without waiting on IME', () => {
    expect(sheetOverlayChromeVisible(true, 'dialog', false)).toBe(true);
  });

  it('hides chrome while the overlay is exiting', () => {
    expect(sheetOverlayChromeVisible(false, 'sheet', true)).toBe(false);
  });
});
