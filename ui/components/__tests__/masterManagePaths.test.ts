import {
  MANAGE_PATH,
  manageHref,
  manageSubcategoriesHref,
} from '@/ui/components/masterManagePaths';

describe('manageSubcategoriesHref', () => {
  it('returns bare subcategories path when no category and global scope', () => {
    expect(
      manageSubcategoriesHref({
        scope: 'global',
        accountId: null,
        categoryId: null,
      }),
    ).toBe('/settings/subcategories');
  });

  it('adds categoryId for scroll deep link', () => {
    expect(
      manageSubcategoriesHref({
        scope: 'global',
        accountId: null,
        categoryId: 'cat-1',
      }),
    ).toBe('/settings/subcategories?categoryId=cat-1');
  });

  it('adds accountId when account-wise and account known', () => {
    expect(
      manageSubcategoriesHref({
        scope: 'account_wise',
        accountId: 'acc-9',
        categoryId: 'cat-1',
      }),
    ).toBe('/settings/subcategories?categoryId=cat-1&accountId=acc-9');
  });

  it('account-wise without accountId omits accountId (same as manageHref)', () => {
    expect(
      manageSubcategoriesHref({
        scope: 'account_wise',
        accountId: null,
        categoryId: 'cat-1',
      }),
    ).toBe('/settings/subcategories?categoryId=cat-1');
  });

  it('encodes query values', () => {
    expect(
      manageSubcategoriesHref({
        scope: 'global',
        accountId: null,
        categoryId: 'a b',
      }),
    ).toBe('/settings/subcategories?categoryId=a+b');
  });
});

describe('MANAGE_PATH', () => {
  it('includes subcategories root', () => {
    expect(MANAGE_PATH.subcategories).toBe('/settings/subcategories');
  });
});

describe('manageHref (regression)', () => {
  it('still appends accountId only for account-wise', () => {
    expect(manageHref(MANAGE_PATH.categories, 'global', 'acc-1')).toBe(
      '/settings/categories',
    );
    expect(manageHref(MANAGE_PATH.categories, 'account_wise', 'acc-1')).toBe(
      '/settings/categories?accountId=acc-1',
    );
  });
});
