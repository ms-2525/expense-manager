import {
  assertCanAddSubcategory,
  assertCanDeleteCategory,
  assertCanEditCategory,
  assertSubcategoryBelongsToCategory,
  isSystemOthersCategory,
  subcategoryMatchesCategory,
  SYSTEM_CATEGORY_NAME,
  SYSTEM_OTHERS_ICON,
} from '../index';

describe('domain/masters Others rules', () => {
  const others = { name: SYSTEM_CATEGORY_NAME, isSystem: true };
  const food = { name: 'Food', isSystem: false };

  it('uses negative circled S (U+1F162) for system Others', () => {
    expect(SYSTEM_OTHERS_ICON).toBe('\u{1F162}');
    expect(SYSTEM_OTHERS_ICON.codePointAt(0)).toBe(0x1f162);
  });

  it('detects system Others', () => {
    expect(isSystemOthersCategory(others)).toBe(true);
    expect(isSystemOthersCategory(food)).toBe(false);
    expect(isSystemOthersCategory({ name: 'Others', isSystem: false })).toBe(
      false,
    );
  });

  it('blocks edit/delete of system Others', () => {
    expect(() => assertCanEditCategory(others)).toThrow(/cannot be edited/i);
    expect(() => assertCanDeleteCategory(others)).toThrow(/cannot be deleted/i);
    expect(() => assertCanEditCategory(food)).not.toThrow();
    expect(() => assertCanDeleteCategory(food)).not.toThrow();
  });

  it('blocks subcategories under Others', () => {
    expect(() => assertCanAddSubcategory(others)).toThrow(/subcategor/i);
    expect(() => assertCanAddSubcategory(food)).not.toThrow();
  });

  it('validates subcategory ↔ category match', () => {
    expect(subcategoryMatchesCategory(null, 'c1')).toBe(true);
    expect(subcategoryMatchesCategory('c1', 'c1')).toBe(true);
    expect(subcategoryMatchesCategory('c1', 'c2')).toBe(false);
    expect(subcategoryMatchesCategory('c1', null)).toBe(false);
    expect(() =>
      assertSubcategoryBelongsToCategory('c1', 'c2'),
    ).toThrow(/belong/i);
    expect(() =>
      assertSubcategoryBelongsToCategory('c1', 'c1'),
    ).not.toThrow();
  });
});
