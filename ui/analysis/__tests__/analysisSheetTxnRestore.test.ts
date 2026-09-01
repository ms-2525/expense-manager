import { ANALYSIS_SHEET_PAGE_SIZE } from '../analysisSheetPaging';
import {
  analysisSheetLimitAfterListChange,
  analysisSheetRestoreIsReady,
  analysisSheetRestoreScrollY,
  captureAnalysisSheetTxnRestore,
  captureListScrollRestore,
} from '../analysisSheetTxnRestore';

describe('captureAnalysisSheetTxnRestore', () => {
  it('keeps a non-negative scroll and Load-next window', () => {
    expect(captureAnalysisSheetTxnRestore(180, 80)).toEqual({
      scrollY: 180,
      visibleLimit: 80,
    });
  });

  it('clamps invalid numbers to 0', () => {
    expect(captureAnalysisSheetTxnRestore(-12, Number.NaN)).toEqual({
      scrollY: 0,
      visibleLimit: 0,
    });
  });
});

describe('analysisSheetLimitAfterListChange', () => {
  it('keeps the Load-next window while a txn Back restore is pending', () => {
    const restore = captureAnalysisSheetTxnRestore(120, 80);
    expect(analysisSheetLimitAfterListChange(restore, 87, ANALYSIS_SHEET_PAGE_SIZE)).toBe(
      80,
    );
  });

  it('falls back to one page when the user dismissed the popup', () => {
    expect(
      analysisSheetLimitAfterListChange(null, 87, ANALYSIS_SHEET_PAGE_SIZE),
    ).toBe(ANALYSIS_SHEET_PAGE_SIZE);
  });
});

describe('analysisSheetRestoreScrollY', () => {
  it('returns the captured offset, or 0 when none', () => {
    expect(
      analysisSheetRestoreScrollY(captureAnalysisSheetTxnRestore(240, 80)),
    ).toBe(240);
    expect(analysisSheetRestoreScrollY(null)).toBe(0);
  });
});

describe('analysisSheetRestoreIsReady', () => {
  it('waits while a popup still has more Load-next rows to mount', () => {
    const restore = captureAnalysisSheetTxnRestore(400, 80);
    expect(analysisSheetRestoreIsReady(restore, 100, 40)).toBe('pending');
    expect(analysisSheetRestoreIsReady(restore, 420, 40)).toBe('ready');
    expect(analysisSheetRestoreIsReady(restore, 100, 80)).toBe('ready');
  });

  it('waits on a full-page list until content covers the saved Y', () => {
    const restore = captureListScrollRestore(400);
    expect(analysisSheetRestoreIsReady(restore, 80, 0)).toBe('pending');
    expect(analysisSheetRestoreIsReady(restore, 420, 0)).toBe('ready');
  });

  it('clears a zero snapshot and ignores a missing one', () => {
    expect(analysisSheetRestoreIsReady(null, 400)).toBe('none');
    expect(
      analysisSheetRestoreIsReady(captureListScrollRestore(0), 400),
    ).toBe('cleared');
  });
});
