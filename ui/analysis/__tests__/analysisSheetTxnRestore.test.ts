import { ANALYSIS_SHEET_PAGE_SIZE } from '../analysisSheetPaging';
import {
  analysisSheetLimitAfterListChange,
  analysisSheetRestoreScrollY,
  captureAnalysisSheetTxnRestore,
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
