import {
  imeHeightOpen,
  overlayDismissesKeyboardFirst,
  overlayIgnoresImeResize,
  overlayShouldStartEnterMotion,
  overlayWaitsForNativeShow,
  OVERLAY_IME_RESIZE_LOCK_MS,
  OVERLAY_NATIVE_SHOW_FALLBACK_MS,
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

describe('overlayDismissesKeyboardFirst', () => {
  it('consumes back / backdrop while the IME is open', () => {
    expect(overlayDismissesKeyboardFirst(280)).toBe(true);
  });

  it('lets the overlay close once the keyboard is down', () => {
    expect(overlayDismissesKeyboardFirst(0)).toBe(false);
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

  it('lets sheets paint even if the IME still reports a height', () => {
    // Search Filters blurs + dismisses, but Android metrics stay stale.
    // Holding chrome left a blank Modal, then the heavy card snapped in.
    expect(sheetLayoutReadyOnOpen('sheet', 320)).toBe(true);
  });
});

describe('overlayWaitsForNativeShow', () => {
  it('waits on native phone windows so enter is not spent off-screen', () => {
    expect(overlayWaitsForNativeShow('android', 'production')).toBe(true);
    expect(overlayWaitsForNativeShow('ios', 'production')).toBe(true);
  });

  it('does not wait on web or Jest (no separate Modal window)', () => {
    expect(overlayWaitsForNativeShow('web', 'production')).toBe(false);
    expect(overlayWaitsForNativeShow('android', 'test')).toBe(false);
  });
});

describe('OVERLAY_NATIVE_SHOW_FALLBACK_MS', () => {
  it('is longer than sheet enter so onShow can win on a slow window', () => {
    expect(OVERLAY_NATIVE_SHOW_FALLBACK_MS).toBeGreaterThan(motionDuration.sheet);
  });
});

describe('overlayShouldStartEnterMotion', () => {
  it('does not start on an unshown window even if the card is ready', () => {
    expect(
      overlayShouldStartEnterMotion({
        nativeWindowShown: false,
        cardLaidOut: true,
        alreadyStarted: false,
      }),
    ).toBe(false);
  });

  it('does not start on onShow before the heavy card has laid out', () => {
    // Category / subcategory lists paint 40 ledger rows in that commit.
    expect(
      overlayShouldStartEnterMotion({
        nativeWindowShown: true,
        cardLaidOut: false,
        alreadyStarted: false,
      }),
    ).toBe(false);
  });

  it('starts once after the window is shown and the card has laid out', () => {
    expect(
      overlayShouldStartEnterMotion({
        nativeWindowShown: true,
        cardLaidOut: true,
        alreadyStarted: false,
      }),
    ).toBe(true);
  });

  it('does not restart the rise if enter already began', () => {
    expect(
      overlayShouldStartEnterMotion({
        nativeWindowShown: true,
        cardLaidOut: true,
        alreadyStarted: true,
      }),
    ).toBe(false);
  });
});

describe('overlayIgnoresImeResize', () => {
  it('ignores IME until the card rise starts', () => {
    expect(overlayIgnoresImeResize(null, 1_000, 260)).toBe(true);
  });

  it('ignores IME for the sheet clock after enter starts', () => {
    expect(OVERLAY_IME_RESIZE_LOCK_MS).toBe(motionDuration.sheet);
    expect(overlayIgnoresImeResize(1_000, 1_000 + 259, 260)).toBe(true);
    expect(overlayIgnoresImeResize(1_000, 1_000 + 260, 260)).toBe(false);
  });
});

describe('sheetOverlayChromeVisible', () => {
  it('paints backdrop and card together after the sheet is ready', () => {
    expect(sheetOverlayChromeVisible(true, 'sheet', true, true)).toBe(true);
  });

  it('holds all chrome until the native Modal window is shown', () => {
    expect(sheetOverlayChromeVisible(true, 'sheet', true, false)).toBe(false);
    expect(sheetOverlayChromeVisible(true, 'dialog', true, false)).toBe(false);
  });

  it('holds all sheet chrome while layout is not ready', () => {
    expect(sheetOverlayChromeVisible(true, 'sheet', false, true)).toBe(false);
  });

  it('lets dialogs paint without waiting on IME once the window is shown', () => {
    expect(sheetOverlayChromeVisible(true, 'dialog', false, true)).toBe(true);
  });

  it('hides chrome when the overlay is unmounted', () => {
    expect(sheetOverlayChromeVisible(false, 'sheet', true, true)).toBe(false);
  });

  it('keeps chrome while the overlay is mounted through exit', () => {
    expect(sheetOverlayChromeVisible(true, 'sheet', true, true)).toBe(true);
  });
});
