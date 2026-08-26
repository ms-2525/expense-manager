import { budgetCardIcon, budgetInnerSurfaceVariant } from '../ui/budgetPaint';

describe('budgetCardIcon', () => {
  it('uses the category icon on a parent card', () => {
    expect(
      budgetCardIcon({
        subcategoryId: null,
        categoryIcon: '🛒',
        subcategoryIcon: '🍎',
      }),
    ).toBe('🛒');
  });

  it('uses the sub-category icon on a leftover slice', () => {
    expect(
      budgetCardIcon({
        subcategoryId: 'fruit',
        categoryIcon: '🛒',
        subcategoryIcon: '🍎',
      }),
    ).toBe('🍎');
  });

  it('returns null when that master has no icon', () => {
    expect(
      budgetCardIcon({
        subcategoryId: 'fruit',
        categoryIcon: '🛒',
        subcategoryIcon: null,
      }),
    ).toBeNull();
  });
});

describe('budgetInnerSurfaceVariant', () => {
  it('paints leftover with the Categories system slate', () => {
    expect(budgetInnerSurfaceVariant({ isLeftover: true })).toBe('system');
  });

  it('keeps named sub-category slices on the custom navy wash', () => {
    expect(budgetInnerSurfaceVariant({ isLeftover: false })).toBe('custom');
  });
});
