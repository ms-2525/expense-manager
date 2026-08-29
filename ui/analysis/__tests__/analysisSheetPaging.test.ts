import {
  ANALYSIS_SHEET_PAGE_SIZE,
  analysisSheetCountLabel,
  analysisSheetHasMore,
  analysisSheetNextLimit,
  analysisSheetSliceLineGroups,
  analysisSheetVisibleLimit,
} from '../analysisSheetPaging';

describe('analysisSheetVisibleLimit', () => {
  it('caps at total and never starts below a page', () => {
    expect(analysisSheetVisibleLimit(10, 40)).toBe(10);
    expect(analysisSheetVisibleLimit(87, 40)).toBe(40);
    expect(analysisSheetVisibleLimit(87, 80)).toBe(80);
    expect(analysisSheetVisibleLimit(87, 200)).toBe(87);
  });

  it('treats 0 / NaN requested as one page', () => {
    expect(analysisSheetVisibleLimit(87, 0)).toBe(ANALYSIS_SHEET_PAGE_SIZE);
    expect(analysisSheetVisibleLimit(87, Number.NaN)).toBe(
      ANALYSIS_SHEET_PAGE_SIZE,
    );
  });

  it('is empty when there are no rows', () => {
    expect(analysisSheetVisibleLimit(0, 40)).toBe(0);
  });
});

describe('analysisSheetHasMore', () => {
  it('is true only while the window is short of the list', () => {
    expect(analysisSheetHasMore(40, 87)).toBe(true);
    expect(analysisSheetHasMore(87, 87)).toBe(false);
    expect(analysisSheetHasMore(0, 0)).toBe(false);
  });
});

describe('analysisSheetCountLabel', () => {
  it('stays silent when empty', () => {
    expect(analysisSheetCountLabel(0, 0)).toBe('');
  });

  it('names a complete list', () => {
    expect(analysisSheetCountLabel(1, 1)).toBe('1 transaction');
    expect(analysisSheetCountLabel(12, 12)).toBe('12 transactions');
  });

  it('says Showing A of B while more remain', () => {
    expect(analysisSheetCountLabel(40, 87)).toBe('Showing 40 of 87');
  });
});

describe('analysisSheetNextLimit', () => {
  it('grows by a page and stops at total', () => {
    expect(analysisSheetNextLimit(40, 87)).toBe(80);
    expect(analysisSheetNextLimit(80, 87)).toBe(87);
    expect(analysisSheetNextLimit(87, 87)).toBe(87);
  });
});

describe('analysisSheetSliceLineGroups', () => {
  it('keeps Paid then Cycle charges and stops at the limit', () => {
    const groups = [
      { key: 'paid', title: 'Paid', transactions: [1, 2] },
      { key: 'charges', title: 'Cycle charges', transactions: [3, 4, 5, 6] },
    ];
    expect(analysisSheetSliceLineGroups(groups, 3)).toEqual([
      { key: 'paid', title: 'Paid', transactions: [1, 2], totalMinor: undefined },
      {
        key: 'charges',
        title: 'Cycle charges',
        transactions: [3],
        totalMinor: undefined,
      },
    ]);
  });

  it('drops later groups once the window is full', () => {
    const groups = [
      { key: 'paid', title: 'Paid', transactions: [1, 2] },
      { key: 'charges', title: 'Cycle charges', transactions: [3] },
    ];
    expect(analysisSheetSliceLineGroups(groups, 2).map((g) => g.key)).toEqual([
      'paid',
    ]);
  });
});
