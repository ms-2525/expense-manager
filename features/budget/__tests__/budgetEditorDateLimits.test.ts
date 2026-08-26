import {
  budgetEditorDateLimits,
  budgetEditorEndIso,
} from '../ui/budgetEditorDateLimits';

describe('budgetEditorDateLimits', () => {
  it('has no calendar floor when there is no parent', () => {
    expect(
      budgetEditorDateLimits({
        parentStartIso: null,
        parentEndIso: null,
        startIso: '2026-08-01',
        endIso: '',
      }),
    ).toEqual({
      startMinIso: null,
      startMaxIso: null,
      endMinIso: null,
      endMaxIso: null,
    });
  });

  it('floors both fields at the category start and caps at the category end', () => {
    expect(
      budgetEditorDateLimits({
        parentStartIso: '2026-04-01',
        parentEndIso: '2027-03-31',
        startIso: '2026-07-01',
        endIso: '2026-12-31',
      }),
    ).toEqual({
      startMinIso: '2026-04-01',
      startMaxIso: '2026-12-31',
      endMinIso: '2026-07-01',
      endMaxIso: '2027-03-31',
    });
  });

  it('leaves the end open when the category has no end', () => {
    expect(
      budgetEditorDateLimits({
        parentStartIso: '2026-04-01',
        parentEndIso: null,
        startIso: '2026-07-01',
        endIso: '',
      }),
    ).toEqual({
      startMinIso: '2026-04-01',
      startMaxIso: null,
      endMinIso: '2026-07-01',
      endMaxIso: null,
    });
  });
});

describe('budgetEditorEndIso', () => {
  it('inherits the category end when the slice end is blank', () => {
    expect(budgetEditorEndIso('', '2027-03-31')).toBe('2027-03-31');
  });

  it('stays blank when the category has no end', () => {
    expect(budgetEditorEndIso('', null)).toBeNull();
  });
});
