import { space } from '@/ui/theme/tokens';

import {
  FILTER_SHEET_JUMP_SECTIONS,
  FILTER_SHEET_SEARCHABLE_SECTION_IDS,
  filterSheetJumpClearsSearch,
  filterSheetJumpSections,
  filterSheetSectionScrollY,
  hideFilterSheetSectionWhenSearching,
  visibleFilterSheetChips,
} from '@/ui/presentation/filterSheetSearch';

const chips = [
  { id: 'hdfc', label: 'HDFC Bank' },
  { id: 'sbi', label: 'SBI' },
  { id: 'food', label: 'Food' },
];

describe('visibleFilterSheetChips', () => {
  it('returns every chip when the query is blank', () => {
    expect(visibleFilterSheetChips(chips, '', [])).toEqual(chips);
    expect(visibleFilterSheetChips(chips, '   ', [])).toEqual(chips);
  });

  it('keeps chips whose names match the query', () => {
    expect(visibleFilterSheetChips(chips, 'hdfc', []).map((c) => c.id)).toEqual([
      'hdfc',
    ]);
  });

  it('keeps a selected chip even when it does not match', () => {
    expect(
      visibleFilterSheetChips(chips, 'food', ['hdfc']).map((c) => c.id),
    ).toEqual(['hdfc', 'food']);
  });

  it('does not duplicate a selected chip that also matches', () => {
    expect(
      visibleFilterSheetChips(chips, 'hdfc', ['hdfc']).map((c) => c.id),
    ).toEqual(['hdfc']);
  });

  it('keeps original order', () => {
    expect(
      visibleFilterSheetChips(chips, 's', ['food']).map((c) => c.id),
    ).toEqual(['sbi', 'food']);
  });
});

describe('hideFilterSheetSectionWhenSearching', () => {
  it('hides only while searching with nothing to show', () => {
    expect(hideFilterSheetSectionWhenSearching(true, 0)).toBe(true);
    expect(hideFilterSheetSectionWhenSearching(true, 1)).toBe(false);
    expect(hideFilterSheetSectionWhenSearching(false, 0)).toBe(false);
  });
});

describe('filterSheetJumpClearsSearch', () => {
  it('clears search when jumping to a hidden long list', () => {
    expect(
      filterSheetJumpClearsSearch({
        query: 'zzz',
        sectionId: 'payees',
        visibleChipCount: 0,
      }),
    ).toBe(true);
  });

  it('does not clear when that list still has chips', () => {
    expect(
      filterSheetJumpClearsSearch({
        query: 'hdfc',
        sectionId: 'accounts',
        visibleChipCount: 1,
      }),
    ).toBe(false);
  });

  it('does not clear for short rows (type, dates, amount)', () => {
    expect(
      filterSheetJumpClearsSearch({
        query: 'zzz',
        sectionId: 'types',
        visibleChipCount: 0,
      }),
    ).toBe(false);
  });
});

describe('FILTER_SHEET_JUMP_SECTIONS', () => {
  it('lists every filter block in sheet order', () => {
    expect(FILTER_SHEET_JUMP_SECTIONS.map((s) => s.id)).toEqual([
      'searchFields',
      'types',
      'dates',
      'accounts',
      'categories',
      'subcategories',
      'payees',
      'paymentModes',
      'tags',
      'amount',
      'link',
      'reconciled',
      'attachment',
      'source',
    ]);
    expect(FILTER_SHEET_SEARCHABLE_SECTION_IDS).toEqual([
      'accounts',
      'categories',
      'subcategories',
      'payees',
      'paymentModes',
      'tags',
    ]);
  });

  it('inserts Cashback % after Account when applying rates', () => {
    expect(filterSheetJumpSections(false).map((s) => s.id)).toEqual(
      FILTER_SHEET_JUMP_SECTIONS.map((s) => s.id),
    );
    expect(filterSheetJumpSections(true).map((s) => s.id)).toEqual([
      'searchFields',
      'types',
      'dates',
      'accounts',
      'cashback',
      'categories',
      'subcategories',
      'payees',
      'paymentModes',
      'tags',
      'amount',
      'link',
      'reconciled',
      'attachment',
      'source',
    ]);
  });
});

describe('filterSheetSectionScrollY', () => {
  it('uses the Subcategories / Linked inset (space[8])', () => {
    expect(filterSheetSectionScrollY(120)).toBe(120 - space[8]);
  });

  it('does not scroll above 0', () => {
    expect(filterSheetSectionScrollY(4)).toBe(0);
  });
});
