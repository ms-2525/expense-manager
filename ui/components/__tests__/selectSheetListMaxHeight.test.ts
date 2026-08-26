import {
  SELECT_SHEET_ROW_HEIGHT,
  SELECT_SHEET_SHORT_LIST_FIT_SLACK,
  selectSheetListMaxHeight,
} from '@/ui/components/selectSheetStyles';

describe('selectSheetListMaxHeight', () => {
  it('sizes a 3-option list taller than the old 3×56 clip height', () => {
    const height = selectSheetListMaxHeight(3, 800);
    expect(height).toBe(
      3 * SELECT_SHEET_ROW_HEIGHT + SELECT_SHEET_SHORT_LIST_FIT_SLACK,
    );
    expect(height).toBeGreaterThan(168);
  });

  it('keeps one- and two-option lists at least the short floor', () => {
    expect(selectSheetListMaxHeight(1, 800)).toBeGreaterThanOrEqual(160);
    expect(selectSheetListMaxHeight(2, 800)).toBeGreaterThanOrEqual(160);
  });

  it('does not exceed the short-list cap for six options', () => {
    expect(selectSheetListMaxHeight(6, 800)).toBeLessThanOrEqual(360);
  });

  it('expands long lists toward most of the screen', () => {
    const tall = selectSheetListMaxHeight(20, 800);
    expect(tall).toBeGreaterThan(360);
    expect(tall).toBeLessThanOrEqual(Math.round(800 * 0.72));
  });
});
