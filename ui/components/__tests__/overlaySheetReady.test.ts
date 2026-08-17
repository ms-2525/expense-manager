import {
  imeHeightOpen,
  sheetLayoutReadyOnOpen,
} from '@/ui/components/overlaySheetReady';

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
