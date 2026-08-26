import {
  budgetEditorSnapshot,
  isBudgetEditorDirty,
} from '../ui/budgetEditorDirty';

const createOpen = {
  categoryId: '',
  subcategoryId: null as string | null,
  grain: 'month' as const,
  amountText: '',
  startIso: '2026-08-01',
  endIso: '',
};

describe('isBudgetEditorDirty', () => {
  it('is clean when Add opens with empty optional fields stored as null', () => {
    const baseline = budgetEditorSnapshot(createOpen);
    const form = budgetEditorSnapshot({
      ...createOpen,
      subcategoryId: '',
    });
    expect(isBudgetEditorDirty(form, baseline)).toBe(false);
  });

  it('is clean when Edit parent has no subcategory', () => {
    const row = {
      categoryId: 'food',
      subcategoryId: null as string | null,
      grain: 'month' as const,
      amountText: '2500.00',
      startIso: '2026-08-19',
      endIso: null as string | null,
    };
    const baseline = budgetEditorSnapshot(row);
    const form = budgetEditorSnapshot({
      ...row,
      subcategoryId: '',
      endIso: '',
    });
    expect(isBudgetEditorDirty(form, baseline)).toBe(false);
  });

  it('is dirty when the amount changes', () => {
    const baseline = budgetEditorSnapshot(createOpen);
    expect(
      isBudgetEditorDirty(
        budgetEditorSnapshot({ ...createOpen, amountText: '5000' }),
        baseline,
      ),
    ).toBe(true);
  });

  it('is dirty when the start date changes', () => {
    const baseline = budgetEditorSnapshot(createOpen);
    expect(
      isBudgetEditorDirty(
        budgetEditorSnapshot({ ...createOpen, startIso: '2026-08-20' }),
        baseline,
      ),
    ).toBe(true);
  });
});
